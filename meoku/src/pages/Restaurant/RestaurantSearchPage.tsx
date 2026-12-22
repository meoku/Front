// SCR-RESTAURANT-0001 식당 고르기. 볼 수 없는 식당의 주소로 들어와도 같은 화면에서 제목과 안내 한 줄만 바뀐다
import { css } from '@emotion/react';
import { BrowserView, MobileView } from 'react-device-detect';
import Navbar from '../../components/Navbar';
import MobileTopBar from '../../components/mobile/MobileTopBar';
import { searchBoxCss } from '../../components/restaurant/RestaurantName';
import RestaurantSearch from '../../components/restaurant/RestaurantSearch';

interface RestaurantSearchPageProps {
  /** 없는 주소이거나 비공개 식당. 둘을 구분해 알려주지 않는다 */
  notVisible?: boolean;
}

const titleCss = css`
  font-size: var(--font_size_20);
  font-weight: var(--font_weight_bold);
  line-height: 26px;
  text-align: center;
  color: var(--color_06);
`;

// 글자가 없어도 자리를 차지해 검색 창 위치가 같다
const noticeCss = css`
  margin-top: 6px;
  text-align: center;
  color: var(--color_05);
`;

const RestaurantSearchPage = ({ notVisible = false }: RestaurantSearchPageProps) => {
  const title = notVisible ? '지금은 볼 수 없는 식당이에요' : '식당을 골라 주세요';

  return (
    <>
      <BrowserView>
        <div
          css={css`
            min-width: 1240px;
          `}
        >
          <Navbar />
          <main
            css={css`
              display: flex;
              flex-direction: column;
              align-items: center;
              padding-top: 36px;
            `}
          >
            <h1 css={titleCss}>{title}</h1>
            <p
              css={[
                noticeCss,
                css`
                  height: 22px;
                  margin-bottom: 14px;
                  font-size: 15px;
                  line-height: 22px;
                `,
              ]}
            >
              {notVisible &&
                '주소가 바뀌었거나 아직 공개 전이에요. 식당 이름으로 다시 찾아 주세요.'}
            </p>
            <div css={searchBoxCss}>
              <RestaurantSearch />
            </div>
          </main>
        </div>
      </BrowserView>
      <MobileView>
        <MobileTopBar />
        <main
          css={css`
            box-sizing: border-box;
            height: 276px;
            padding: 24px 20px 0;
          `}
        >
          <h1 css={titleCss}>{title}</h1>
          <p
            css={[
              noticeCss,
              css`
                height: 40px;
                margin-bottom: 14px;
                font-size: var(--font_size_14);
                line-height: 20px;
              `,
            ]}
          >
            {notVisible && (
              <>
                주소가 바뀌었거나 아직 공개 전이에요.
                <br />
                식당 이름으로 다시 찾아 주세요.
              </>
            )}
          </p>
          <RestaurantSearch />
        </main>
      </MobileView>
    </>
  );
};

export default RestaurantSearchPage;
