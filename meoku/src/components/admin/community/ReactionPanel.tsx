// 이용자 의견의 메뉴 반응: 왼쪽은 고른 주의 코너마다 추천, 오른쪽은 메뉴마다 지금까지의 좋아요 (REQ-0006, BR-COMMUNITY-0022)
import { css } from '@emotion/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReactNode, useState } from 'react';
import { isMobile } from 'react-device-detect';
import {
  CornerReaction,
  fetchCornerReactions,
  fetchMenuReactions,
} from '../../../api/communityAdminApi';
import { formatDate, getWeekOfMonth } from '../../../utils/dateUtils';
import { weekDates } from '../../../utils/menuWeek';
import { failOffline } from '../../../hooks/useCommunity';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import { emptyCss } from '../../community/communityStyles';
import { panelCss } from '../adminStyles';
import AdminMore from '../AdminMore';
import { useMoreFocus, useShown } from '../../../hooks/useMore';

const headCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
  margin-bottom: 8px;
  font-size: var(--font_size_14);
  color: var(--color_05);
  h2 {
    font-size: var(--font_size_18);
    font-weight: var(--font_weight_bold);
    color: #000;
  }
  ${isMobile && 'height: 48px;'}
`;

const arrowCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${isMobile ? 48 : 44}px;
  height: ${isMobile ? 48 : 44}px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: none;
  color: var(--color_05);
  cursor: pointer;
  &:hover {
    background: var(--background_color_01);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;

const tableCss = css`
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: var(--font_size_14);
  line-height: 1.5;
  color: var(--color_05);
  th,
  td {
    vertical-align: middle;
    text-align: left;
  }
  thead th {
    font-weight: var(--font_weight_regular);
  }
  td,
  tbody th {
    box-sizing: border-box;
    height: 48px;
    padding: 6px 0;
    border-top: 1px solid var(--color_02);
    overflow-wrap: anywhere;
  }
  td:not(:first-of-type),
  thead th:not(:first-of-type) {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  thead th {
    height: 36px;
  }
  tbody tr:first-of-type > * {
    border-top-color: var(--color_03);
  }
`;

/** 카드 안이라 오류 안내의 테두리를 지운다 */
const errorCss = css`
  & > div {
    border: 0;
    box-shadow: none;
  }
`;

const strongCss = css`
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
`;

/** '2026-12-28' → '12월 28일 (월)' */
const dayTitle = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${m}월 ${d}일 (${'일월화수목금토'[new Date(y, m - 1, d).getDay()]})`;
};

/** '2026-12-28' → '12.28'. 올해가 아니면 연도도 적는다 */
const dayText = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${y === formatDate(new Date()).slice(0, 4) ? '' : `${y}.`}${m}.${d}`;
};

const Card = ({
  title,
  side,
  children,
}: {
  title: string;
  side: ReactNode;
  children: ReactNode;
}) => (
  <section
    aria-label={title}
    css={[
      panelCss,
      css`
        min-width: 0;
        padding: ${isMobile ? '12px 16px 8px' : '24px 28px 12px'};
        ${isMobile &&
        'border-radius: var(--radius_mobile); line-height: 1.5; word-break: keep-all;'}
      `,
    ]}
  >
    <div css={headCss}>
      <h2>{title}</h2>
      {side}
    </div>
    {children}
  </section>
);

const CornerTable = ({ rows }: { rows: CornerReaction[] }) => (
  <table aria-label="코너마다 추천" css={tableCss}>
    <tbody>
      {rows.map(({ mealName, cornerName, firstMenu, menuCount, likeCount }) => (
        <tr key={`${mealName}-${cornerName}`}>
          <th
            scope="row"
            css={[
              strongCss,
              css`
                width: 32%;
                padding-right: 16px !important;
              `,
            ]}
          >
            {mealName} {cornerName}
          </th>
          <td>
            {firstMenu}
            {menuCount > 1 && ` 외 ${menuCount - 1}`}
          </td>
          <td
            css={[
              strongCss,
              css`
                width: ${isMobile ? 48 : 64}px;
              `,
            ]}
          >
            {likeCount}명
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const ReactionPanel = ({ restaurantId }: { restaurantId: number }) => {
  const [date, setDate] = useState(() => new Date());
  const week = weekDates(date);
  const [from, to] = [week[0], week[6]];
  const corners = useQuery({
    queryKey: ['adminCommunity', restaurantId, 'cornerReactions', from],
    queryFn: () => fetchCornerReactions(restaurantId, from, to),
    // 주를 넘기는 동안 목록이 비었다 차며 번쩍이지 않게 한다
    placeholderData: keepPreviousData,
    ...failOffline,
  });
  const menus = useQuery({
    queryKey: ['adminCommunity', restaurantId, 'menuReactions'],
    queryFn: () => fetchMenuReactions(restaurantId),
    ...failOffline,
  });
  const { shown, showMore } = useShown();
  const hasMore = (menus.data?.length ?? 0) > shown;
  const keepFocus = useMoreFocus('[data-menu-like]', hasMore);
  const move = (days: number) =>
    setDate((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + days));
  const days = [...new Set(corners.data?.map(({ menuDate }) => menuDate))];

  return (
    <main
      css={css`
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        align-items: start;
        gap: 20px;
        padding: 24px 40px 56px;
        ${isMobile && 'grid-template-columns: minmax(0, 1fr); gap: 16px; padding: 16px 16px 24px;'}
      `}
    >
      <Card
        title="코너 추천"
        side={
          <div
            css={css`
              display: flex;
              align-items: center;
              gap: 4px;
              font-size: var(--font_size_16);
            `}
          >
            <button type="button" aria-label="이전 주" onClick={() => move(-7)} css={arrowCss}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <b
              aria-live="polite"
              css={[
                strongCss,
                css`
                  min-width: 80px;
                  text-align: center;
                `,
              ]}
            >
              {getWeekOfMonth(date)}
            </b>
            <button type="button" aria-label="다음 주" onClick={() => move(7)} css={arrowCss}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        }
      >
        {!corners.data ? (
          corners.isError ? (
            <div css={errorCss}>
              <ErrorNotice onRetry={() => corners.refetch()} />
            </div>
          ) : (
            <Loading clickThrough />
          )
        ) : (
          <div
            css={css`
              opacity: ${corners.isPlaceholderData ? 0.4 : 1};
            `}
          >
            {days.length === 0 && <p css={emptyCss}>이 주에는 추천받은 코너가 없어요.</p>}
            {days.map((day) => (
              <div key={day}>
                <h3
                  css={css`
                    padding: 16px 0 8px;
                    font-size: var(--font_size_14);
                    font-weight: var(--font_weight_bold);
                    color: var(--color_05);
                  `}
                >
                  {dayTitle(day)}
                </h3>
                <CornerTable rows={corners.data.filter(({ menuDate }) => menuDate === day)} />
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="메뉴 좋아요" side="지금까지">
        {!menus.data ? (
          menus.isError ? (
            <div css={errorCss}>
              <ErrorNotice onRetry={() => menus.refetch()} />
            </div>
          ) : (
            <Loading clickThrough />
          )
        ) : menus.data.length === 0 ? (
          <p css={emptyCss}>아직 좋아요를 받은 메뉴가 없어요.</p>
        ) : (
          <table aria-label="메뉴마다 좋아요" css={tableCss}>
            <colgroup>
              <col />
              <col width={isMobile ? 48 : 80} />
              <col width={isMobile ? 48 : 80} />
              <col width={isMobile ? 60 : 104} />
            </colgroup>
            <thead>
              <tr>
                {['메뉴', '좋아요', '나온 횟수', '최근 나온 날'].map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {menus.data
                .slice(0, shown)
                .map(({ menuItemId, menuItemName, likeCount, servedCount, lastDate }) => (
                  <tr key={menuItemId} data-menu-like>
                    <td
                      css={css`
                        font-size: var(--font_size_16);
                        color: var(--color_06);
                      `}
                    >
                      {menuItemName}
                    </td>
                    <td css={strongCss}>{likeCount}명</td>
                    <td>{servedCount}번</td>
                    {/* 휴대폰은 지난해 날짜의 연도를 윗줄에 */}
                    <td>
                      {lastDate &&
                        (isMobile
                          ? dayText(lastDate).replace(/^(\d{4})\./, '$1 ')
                          : dayText(lastDate))}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
        {hasMore && (
          <AdminMore
            onClick={() => {
              keepFocus();
              showMore();
            }}
          />
        )}
      </Card>
    </main>
  );
};

export default ReactionPanel;
