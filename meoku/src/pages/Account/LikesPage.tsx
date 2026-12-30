// SCR-COMMUNITY-0008 내가 좋아요한 메뉴 (BR-COMMUNITY-0018)
import { css } from '@emotion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isMobile } from 'react-device-detect';
import { Link, useNavigate } from 'react-router-dom';
import { fetchLikedMenus, LikedMenu, likeMenu } from '../../api/communityApi';
import Toast from '../../components/admin/Toast';
import AuthLayout from '../../components/auth/AuthLayout';
import MemberOnly from '../../components/auth/MemberOnly';
import { titleCss } from '../../components/auth/authStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import {
  buttonCss,
  emptyCss,
  panelCss,
  primaryButtonCss,
  tagCss,
  themeTagCss,
} from '../../components/community/communityStyles';
import LikeButton from '../../components/community/LikeButton';
import { useLike } from '../../hooks/useLike';
import { useMoreFocus } from '../../hooks/useMore';
import { failOffline } from '../../hooks/useCommunity';
import { likedMenusKey, showMenuLike } from '../../hooks/useMenuLikes';
import { MyAccount } from '../../type/restaurant';
import { formatDate } from '../../utils/dateUtils';
import { returnPath } from '../../utils/returnTo';

const PAGE_SIZE = 20;

/** 풀어도 화면을 나가기 전까지는 목록에 남는다 */
type Row = LikedMenu & { liked: boolean };

/** '2026-12-29' → '12.29 (화)'. 올해가 아니면 연도도 적는다 */
const dayText = (date: string, today: string) => {
  const [y, m, d] = date.split('-');
  const weekday = '일월화수목금토'[new Date(Number(y), Number(m) - 1, Number(d)).getDay()];
  return `${y === today.slice(0, 4) ? '' : `${y}.`}${m}.${d} (${weekday})`;
};

const shopCss = css`
  font-size: var(--font_size_14);
  line-height: 20px;
  color: var(--color_05);
`;

const rowCss = css`
  box-sizing: border-box;
  display: grid;
  align-items: center;
  border-bottom: 1px solid var(--color_02);
  list-style: none;
  &:last-child {
    border-bottom: 0;
  }
  /* 푼 줄의 바탕색이 상자의 둥근 모서리를 넘지 않게 한다 */
  &:first-of-type {
    border-top-left-radius: inherit;
    border-top-right-radius: inherit;
  }
  &:last-child {
    border-bottom-left-radius: inherit;
    border-bottom-right-radius: inherit;
  }
  ${isMobile
    ? css`
        grid-template-columns: minmax(0, 1fr) 64px;
        gap: 4px 8px;
        min-height: 76px;
        padding: 12px 4px 12px 16px;
      `
    : css`
        grid-template-columns: minmax(0, 1fr) 184px 64px;
        column-gap: 16px;
        min-height: 60px;
        padding: 8px 12px 8px 24px;
      `}
`;

const nameCss = css`
  font-size: var(--font_size_16);
  font-weight: var(--font_weight_bold);
  line-height: 1.4;
  color: #000;
  overflow-wrap: anywhere;
`;

const dateCss = css`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 24px;
  font-size: var(--font_size_14);
  line-height: 24px;
  white-space: nowrap;
  color: var(--color_05);
`;

const offCss = css`
  color: var(--color_05);
`;

const MenuRow = ({ menu, today, onToggle }: { menu: Row; today: string; onToggle: () => void }) => {
  const { menuItemName, likeCount, liked, nextDate, nextMeal, lastDate } = menu;
  return (
    <li
      data-like
      css={[
        rowCss,
        !liked &&
          css`
            background: var(--background_color_01);
          `,
      ]}
    >
      <p css={[nameCss, !liked && offCss]}>{menuItemName}</p>
      {nextDate ? (
        <p
          css={[
            dateCss,
            css`
              font-size: var(--font_size_16);
              color: #000;
            `,
            !liked && offCss,
          ]}
        >
          <span css={liked ? themeTagCss : tagCss}>나올 날</span>
          {[nextDate === today ? '오늘' : dayText(nextDate, today), nextMeal].join(' ').trim()}
        </p>
      ) : (
        lastDate && (
          <p css={dateCss}>
            <span css={tagCss}>나온 날</span>
            {dayText(lastDate, today)}
          </p>
        )
      )}
      <div
        css={
          isMobile
            ? css`
                grid-column: 2;
                grid-row: 1 / span ${nextDate || lastDate ? 2 : 1};
              `
            : css`
                grid-column: 3;
              `
        }
      >
        <LikeButton
          variant="row"
          name={menuItemName}
          count={likeCount}
          liked={liked}
          onToggle={onToggle}
        />
      </div>
    </li>
  );
};

const Likes = ({ me, onLeave }: { me: MyAccount; onLeave: () => void }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [shown, setShown] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const press = useLike((text) => setNotice({ id: Date.now(), text }));

  const queryKey = likedMenusKey(me.id);
  const { data, isError, refetch } = useQuery({
    queryKey,
    queryFn: async () => (await fetchLikedMenus()).map((menu): Row => ({ ...menu, liked: true })),
    // 보는 동안 다시 읽으면 방금 푼 줄이 사라져 되돌릴 수 없다. 들어올 때마다 새로 읽는다
    staleTime: Infinity,
    gcTime: 0,
    ...failOffline,
  });

  const mine = me.myRestaurant?.publicYn === 'Y' ? me.myRestaurant : null;
  const isMine = (row: Row) => row.addressCode === mine?.addressCode;
  const rows = data?.filter(isMine) ?? [];
  const keepFocus = useMoreFocus('[data-like]', rows.length > shown);
  const count = rows.filter(({ liked }) => liked).length;
  const oldRows = data?.filter((row) => !isMine(row)) ?? [];
  const oldShops = [...new Set(oldRows.map(({ addressCode }) => addressCode))].map(
    (code) => [code, oldRows.filter(({ addressCode }) => addressCode === code)] as const,
  );
  const today = formatDate(new Date());
  let emptyTexts = [
    '아직 좋아요한 메뉴가 없어요.',
    '식단표에서 코너를 누르고 메뉴의 하트를 눌러 보세요.',
  ];
  if (!mine)
    emptyTexts = me.myRestaurant
      ? ['내 식당을 지금은 볼 수 없어요.', '식당을 다시 골라 주세요.']
      : ['아직 고른 식당이 없어요.', '내 식당을 고르면 메뉴에 하트를 누를 수 있어요.'];

  const toggle = ({ addressCode, menuItemId, likeCount, liked }: Row) =>
    press({
      id: `${me.id}:${addressCode}:menu:${menuItemId}`,
      queryKeys: [queryKey, ['menuLikes', addressCode]],
      current: { count: likeCount, liked },
      show: (like) => {
        queryClient.setQueryData<Row[]>(queryKey, (old) =>
          old?.map((row) =>
            row.menuItemId === menuItemId
              ? { ...row, likeCount: like.count, liked: like.liked }
              : row,
          ),
        );
        // 식단표로 돌아갔을 때 옛 하트가 잠깐 보이지 않게 한다
        showMenuLike(queryClient, addressCode, me.id, menuItemId, like);
      },
      send: (next) => likeMenu(addressCode, menuItemId, next),
      // 로그인이 풀리면 MemberOnly 가 로그인 화면으로 보낸다
      onExpired: () => {},
    });

  return (
    <AuthLayout wide onBack={() => navigate(returnPath())} onLogout={onLeave}>
      <h1 css={titleCss}>
        내가 좋아요한 메뉴
        {count > 0 && (
          <span
            css={css`
              margin-left: 8px;
              font-weight: var(--font_weight_regular);
              color: var(--color_05);
            `}
          >
            {count}개
          </span>
        )}
      </h1>
      <p
        css={[
          shopCss,
          css`
            margin: 8px 0 ${isMobile ? 20 : 24}px;
            text-align: center;
          `,
        ]}
      >
        {mine?.restaurantName}
      </p>
      {!data ? (
        isError ? (
          <ErrorNotice onRetry={() => refetch()} />
        ) : (
          <Loading clickThrough />
        )
      ) : (
        <>
          {rows.length > 0 ? (
            <ul css={panelCss}>
              {rows.slice(0, shown).map((row) => (
                <MenuRow
                  key={row.menuItemId}
                  menu={row}
                  today={today}
                  onToggle={() => toggle(row)}
                />
              ))}
            </ul>
          ) : (
            <div
              css={[
                panelCss,
                emptyCss,
                css`
                  flex-direction: column;
                  gap: 20px;
                  padding: 0 20px;
                  line-height: 1.6;
                  text-align: center;
                `,
              ]}
            >
              <p>
                {emptyTexts[0]}
                <br />
                {emptyTexts[1]}
              </p>
              <Link
                to={mine ? `/restaurants/${encodeURIComponent(mine.addressCode)}` : '/me'}
                css={[
                  buttonCss,
                  primaryButtonCss,
                  css`
                    text-decoration: none;
                  `,
                ]}
              >
                {mine ? '식단 보러 가기' : '내 식당 고르기'}
              </Link>
            </div>
          )}
          {rows.length > shown && (
            <button
              type="button"
              onClick={() => {
                keepFocus();
                setShown(shown + PAGE_SIZE);
              }}
              css={[
                buttonCss,
                css`
                  display: flex;
                  width: ${isMobile ? '100%' : '200px'};
                  margin: 16px auto 0;
                `,
              ]}
            >
              더보기
            </button>
          )}
          {oldShops.length > 0 && (
            <section
              css={css`
                margin-top: ${isMobile ? 40 : 48}px;
              `}
            >
              <h2
                css={css`
                  font-size: ${isMobile ? 'var(--font_size_16)' : 'var(--font_size_18)'};
                  font-weight: var(--font_weight_bold);
                  line-height: 1.4;
                  color: var(--color_06);
                `}
              >
                전에 다니던 식당
              </h2>
              {oldShops.map(([addressCode, menus]) => (
                <div
                  key={addressCode}
                  css={css`
                    margin-bottom: 20px;
                  `}
                >
                  <p
                    css={[
                      shopCss,
                      css`
                        margin: 4px 0 12px;
                      `,
                    ]}
                  >
                    {menus[0].restaurantName}
                  </p>
                  <ul css={panelCss}>
                    {menus.map(({ menuItemId, menuItemName }) => (
                      <li
                        key={menuItemId}
                        css={[
                          rowCss,
                          css`
                            grid-template-columns: minmax(0, 1fr);
                            min-height: 60px;
                          `,
                        ]}
                      >
                        <p css={nameCss}>{menuItemName}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {notice && (
        <Toast key={notice.id} done={false} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </AuthLayout>
  );
};

const LikesPage = () => <MemberOnly>{(me, leave) => <Likes me={me} onLeave={leave} />}</MemberOnly>;

export default LikesPage;
