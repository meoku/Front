// 식당 이름 검색칸과 결과 자리. 식단표의 "다른 식당 찾기"와 식당 고르기 화면이 같이 쓴다.
// 다른 식당 목록은 보여주지 않고, 이름을 검색했을 때만 공개 식당이 나온다 (BR-RESTAURANT-0006)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RestaurantSearchItem, searchRestaurants } from '../../api/publicApi';
import { findNameMatch, isBlankName } from '../../utils/restaurantName';

const hintCss = css`
  padding: 6px 4px 0;
  font-size: var(--font_size_14);
  line-height: 1.6;
  word-break: keep-all;
  color: var(--color_05);
  b {
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
`;

/** 이름에서 검색어와 맞는 부분만 색으로 표시한다 */
const Highlight = ({ name, keyword }: { name: string; keyword: string }) => {
  const match = findNameMatch(name, keyword);
  if (!match) return <>{name}</>;
  const [start, end] = match;
  return (
    <>
      {name.slice(0, start)}
      <mark
        css={css`
          background: none;
          color: var(--color_01);
        `}
      >
        {name.slice(start, end)}
      </mark>
      {name.slice(end)}
    </>
  );
};

interface RestaurantSearchProps {
  /** 지금 보는 식당의 주소 코드 */
  currentCode?: string;
  autoFocus?: boolean;
  /** 결과를 골랐을 때. 지금 보는 식당을 고르면 옮기지 않고 이것만 부른다 */
  onPick?: () => void;
  /** 넘기면 식당으로 옮기지 않고 고른 식당만 알려 준다 */
  onSelect?: (restaurant: RestaurantSearchItem) => void;
  /** currentCode 식당 옆의 글자 */
  currentLabel?: string;
}

/** 크기는 늘 높이 166이다. 결과가 많으면 결과 자리 안에서 넘겨 본다 */
const RestaurantSearch = ({
  currentCode,
  autoFocus,
  onPick,
  onSelect,
  currentLabel = '지금 보는 식당',
}: RestaurantSearchProps) => {
  const [text, setText] = useState('');
  const [keyword, setKeyword] = useState('');

  // 글자를 칠 때마다 묻지 않고 잠깐 멈췄을 때 찾는다
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(isBlankName(text) ? '' : text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ['restaurantSearch', keyword],
    queryFn: () => searchRestaurants(keyword),
    enabled: keyword !== '',
    staleTime: 60 * 1000,
  });

  let result: JSX.Element;
  if (keyword === '') {
    result = <p css={hintCss}>이름을 검색하면 여기에 나와요.</p>;
  } else if (data && data.length > 0) {
    result = (
      <ul aria-label="검색 결과">
        {data.map(({ restaurantName, addressCode }) => {
          const now = addressCode === currentCode;
          return (
            <li key={addressCode}>
              <Link
                to={`/restaurants/${addressCode}`}
                aria-current={now ? 'page' : undefined}
                title={restaurantName}
                onClick={(e) => {
                  if (now || onSelect) e.preventDefault();
                  onSelect?.({ restaurantName, addressCode });
                  onPick?.();
                }}
                css={css`
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  gap: 10px;
                  height: 48px;
                  padding: 0 var(--space_3);
                  border-radius: 8px;
                  background: ${now ? 'var(--color_02)' : 'none'};
                  font-size: 15px;
                  font-weight: ${now ? 'var(--font_weight_bold)' : 'inherit'};
                  color: var(--color_06);
                  text-decoration: none;
                  &:focus-visible {
                    outline: 2px solid var(--color_06);
                    outline-offset: -2px;
                  }
                `}
              >
                <span
                  css={css`
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                  `}
                >
                  <Highlight name={restaurantName} keyword={keyword} />
                </span>
                {now && (
                  <small
                    css={css`
                      flex: none;
                      font-size: var(--font_size_12);
                      font-weight: var(--font_weight_regular);
                      color: var(--color_05);
                    `}
                  >
                    {currentLabel}
                  </small>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  } else if (data) {
    result = (
      <p css={hintCss}>
        <b>찾는 식당이 없어요.</b>
        <br />
        이름을 다시 확인하거나, 식당에 붙은 QR로 들어와 주세요.
      </p>
    );
  } else if (isError && !isFetching) {
    // 높이 108 안에 들어가야 해서 ErrorNotice 카드 대신 같은 문장만 쓴다
    result = (
      <div css={hintCss}>
        <b>불러오지 못했어요</b>
        <br />
        잠시 후 다시 시도해 주세요.
        <br />
        <button
          type="button"
          onClick={() => refetch()}
          css={css`
            height: 36px;
            margin-top: 6px;
            padding: 0 12px;
            border: var(--border_default);
            border-radius: 8px;
            background: var(--background_color_02);
            font-family: inherit;
            font-size: 13px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
            cursor: pointer;
          `}
        >
          다시 시도
        </button>
      </div>
    );
  } else {
    result = <p css={hintCss}>찾는 중…</p>;
  }

  return (
    <div
      css={css`
        text-align: left;
      `}
    >
      <label
        css={css`
          box-sizing: border-box;
          display: flex;
          align-items: center;
          gap: var(--space_2);
          height: 48px;
          padding: 0 14px;
          border: var(--border_default);
          border-radius: 10px;
          background: var(--background_color_02);
          color: var(--color_05);
          &:focus-within {
            border-color: var(--color_06);
          }
        `}
      >
        <Search
          size={20}
          aria-hidden="true"
          css={css`
            flex: none;
          `}
        />
        <input
          type="search"
          aria-label="식당 이름 검색"
          placeholder="식당 이름 검색"
          maxLength={50}
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value)}
          css={css`
            flex: 1;
            min-width: 0;
            height: 100%;
            border: 0;
            outline: 0;
            background: none;
            font-family: inherit;
            font-size: var(--font_size_16);
            color: #000;
            &::placeholder {
              color: var(--color_05);
            }
            /* 브라우저가 그리는 파란 × 대신 우리 색으로 */
            &::-webkit-search-cancel-button {
              appearance: none;
              width: ${isMobile ? 44 : 24}px;
              height: ${isMobile ? 44 : 24}px;
              margin-right: ${isMobile ? -10 : 0}px;
              background: url('/icClose.svg') center / 24px no-repeat;
              cursor: pointer;
            }
          `}
        />
      </label>
      <div
        aria-live="polite"
        css={css`
          height: 108px;
          margin-top: 10px;
          overflow-y: auto;
        `}
      >
        {result}
      </div>
    </div>
  );
};

export default RestaurantSearch;
