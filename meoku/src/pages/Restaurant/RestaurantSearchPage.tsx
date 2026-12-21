// SCR-RESTAURANT-0001 식당 선택: 다른 식당 목록은 보여주지 않고, 이름을 검색했을 때만 공개 식당이 나온다
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import icNav from '../../assets/icNav.svg';
import { searchRestaurants } from '../../api/publicApi';
import ErrorNotice from '../../components/common/ErrorNotice';

const box = css`
  box-sizing: border-box;
  width: 100%;
  border: var(--border_default);
  border-radius: var(--radius_widget);
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
`;

// 이름에서 검색어 부분만 강조
const Highlight = ({ text, term }: { text: string; term: string }) => {
  const at = text.toLowerCase().indexOf(term.toLowerCase());
  if (at < 0 || !term) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark
        css={css`
          background: none;
          color: var(--color_01);
        `}
      >
        {text.slice(at, at + term.length)}
      </mark>
      {text.slice(at + term.length)}
    </>
  );
};

const RestaurantSearchPage = () => {
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');

  // 글자를 칠 때마다 묻지 않고 잠깐 멈췄을 때 찾는다
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['restaurantSearch', term],
    queryFn: () => searchRestaurants(term),
    enabled: term !== '',
    staleTime: 60 * 1000,
  });

  return (
    <div
      css={css`
        min-height: 100vh;
        background: var(--background_color_01);
      `}
    >
      <header
        css={css`
          display: flex;
          align-items: center;
          height: 56px;
          padding: 0 var(--space_4);
          border-bottom: 1px solid rgba(0, 0, 0, 0.2);
          background: var(--background_color_02);
        `}
      >
        <img src={icNav} alt="먹구" height={32} />
      </header>
      <main
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          width: min(560px, calc(100% - 32px));
          margin: 0 auto;
          padding-top: clamp(32px, 10vh, 80px);
        `}
      >
        <h1
          css={css`
            margin: 0;
            font-size: clamp(22px, 6vw, 28px);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
            text-align: center;
          `}
        >
          어느 식당의 식단표를 볼까요?
        </h1>
        <p
          css={css`
            margin: 10px 0 28px;
            font-size: 15px;
            color: var(--color_05);
            text-align: center;
          `}
        >
          식당 이름을 검색하거나, 식당에 붙은 QR로 들어와 주세요.
        </p>
        <label
          css={[
            box,
            css`
              display: flex;
              align-items: center;
              gap: 10px;
              height: 60px;
              padding: 0 18px;
              color: var(--color_05);
              &:focus-within {
                border-color: var(--color_06);
              }
            `,
          ]}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            aria-label="식당 이름 검색"
            placeholder="식당 이름 검색"
            maxLength={50}
            value={text}
            onChange={(e) => setText(e.target.value)}
            css={css`
              flex: 1;
              min-width: 0;
              height: 100%;
              border: 0;
              background: none;
              outline: none;
              font-family: inherit;
              font-size: 18px;
              color: #000;
              &::placeholder {
                color: var(--color_04);
              }
            `}
          />
        </label>
        <div
          aria-live="polite"
          css={css`
            width: 100%;
            margin-top: var(--space_2);
          `}
        >
          {term !== '' && isError && <ErrorNotice onRetry={() => refetch()} />}
          {term !== '' && !isError && isFetching && !data && (
            <p
              role="status"
              css={css`
                padding: var(--space_4);
                text-align: center;
                color: var(--color_05);
              `}
            >
              찾는 중…
            </p>
          )}
          {term !== '' && !isError && data && data.length === 0 && (
            <div
              css={[
                box,
                css`
                  padding: 28px 20px;
                  text-align: center;
                `,
              ]}
            >
              <p
                css={css`
                  margin: 0;
                  font-size: 17px;
                  font-weight: var(--font_weight_bold);
                  color: var(--color_06);
                `}
              >
                찾는 식당이 없어요
              </p>
              <p
                css={css`
                  margin: 6px 0 0;
                  font-size: 14px;
                  color: var(--color_05);
                `}
              >
                식당에 붙은 QR로 들어와 주세요.
              </p>
            </div>
          )}
          {term !== '' && !isError && data && data.length > 0 && (
            <ul
              css={[
                box,
                css`
                  margin: 0;
                  padding: 0;
                  list-style: none;
                  overflow: hidden;
                `,
              ]}
            >
              {data.map(({ restaurantName, addressCode }) => (
                <li key={addressCode}>
                  <Link
                    to={`/restaurants/${addressCode}`}
                    css={css`
                      display: flex;
                      align-items: center;
                      justify-content: space-between;
                      min-height: 60px;
                      padding: 0 20px;
                      font-size: 17px;
                      font-weight: var(--font_weight_bold);
                      color: var(--color_06);
                      &:hover,
                      &:focus-visible {
                        background: var(--color_02);
                      }
                    `}
                  >
                    <span>
                      <Highlight text={restaurantName} term={term} />
                    </span>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
};

export default RestaurantSearchPage;
