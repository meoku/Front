// SCR-MENU-0008 메뉴 상세. 코너의 대표 메뉴를 크게, 함께 나오는 메뉴를 그 아래에 (REQ-0002, REQ-0003)
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useId } from 'react';
import { isMobile } from 'react-device-detect';
import { CornerKey, fetchMenuHistory } from '../../api/communityApi';
import icNewTag from '../../assets/icNewTag.svg';
import { useMemberAction } from '../../hooks/useCommunity';
import { useMenuLikes } from '../../hooks/useMenuLikes';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { formatDate } from '../../utils/dateUtils';
import { BoardDetail, isMainCorner } from '../../utils/menuSections';
import CommunityDialog from '../community/CommunityDialog';
import LikeButton, { Heart } from '../community/LikeButton';
import { showName } from './WeekMenuBoard';

const grayCss = css`
  font-size: var(--font_size_14);
  color: var(--color_05);
`;

/** '2026-12-28' → '12월 28일 (월)' */
const dayTitle = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${m}월 ${d}일 (${'일월화수목금토'[new Date(y, m - 1, d).getDay()]})`;
};

interface CornerDetailProps {
  corner: CornerKey;
  detail: BoardDetail;
  newTagIds: number[];
  member: ReturnType<typeof useMemberAction>;
  onClose: () => void;
}

const CornerDetail = ({ corner, detail, newTagIds, member, onClose }: CornerDetailProps) => {
  const { restaurant } = useRestaurant();
  const titleId = useId();
  const items = detail.subBridgeList.flatMap(({ menuItemId, menuItemName }) => {
    const name = showName(menuItemName).trim();
    return name ? [{ id: menuItemId == null ? null : Number(menuItemId), name }] : [];
  });
  const ids = [...new Set(items.flatMap(({ id }) => id ?? []))].sort((a, b) => a - b);
  const likes = useMenuLikes(member, ids);
  const history = useQuery({
    queryKey: ['menuHistory', restaurant.addressCode, ids],
    queryFn: () => fetchMenuHistory(restaurant.addressCode, ids),
    enabled: ids.length > 0,
  });

  const served = corner.menuDate <= formatDate(new Date());
  const timesOf = (id: number | null) =>
    history.data?.find(({ menuItemId }) => menuItemId === id)?.recentCount;
  // 오늘까지 한 번이라도 나온 메뉴에만 하트가 있다 (BR-COMMUNITY-0020)
  const hasHeart = (id: number | null): id is number =>
    id !== null && !likes.failed && (served || timesOf(id) !== undefined);
  const heart = (id: number, name: string, variant: 'title' | 'side') => (
    <LikeButton
      variant={variant}
      name={name}
      {...likes.get(id)}
      onToggle={likes.toggle && (() => likes.toggle?.(id))}
    />
  );

  const [main, ...others] = items;
  const times = main && timesOf(main.id);
  let timesText: ReactNode = <>&nbsp;</>;
  // 번호가 없는 메뉴는 나온 횟수를 알 수 없다
  if (history.data && main && main.id !== null) {
    if (times === undefined) timesText = '처음 나오는 메뉴';
    else timesText = times === 0 ? '최근 3개월 동안 안 나옴' : `최근 3개월 ${times}번 나옴`;
  }
  const isNew = isMainCorner(detail) && typeof main?.id === 'number' && newTagIds.includes(main.id);

  return (
    <CommunityDialog
      title={
        <>
          {isNew && <img src={icNewTag} alt="NEW" width={18} height={18} />}
          <span>{main?.name ?? corner.cornerName}</span>
        </>
      }
      onClose={onClose}
      describedBy={titleId}
      css={css`
        ${!isMobile && 'width: 440px;'}
        display: grid;
        grid-template-columns: minmax(0, auto) 1fr;
        align-items: center;
        & > * {
          grid-column: 1 / -1;
        }
        & > h2 {
          grid-row: 2;
          grid-column: 1;
          display: flex;
          align-items: center;
          gap: 8px;
          min-height: 44px;
          margin-top: 2px;
          font-size: var(--font_size_24);
          line-height: 1.3;
          color: var(--color_06);
          overflow-wrap: anywhere;
          img {
            flex: none;
          }
          span {
            min-width: 0;
          }
        }
      `}
    >
      <p
        id={titleId}
        css={[
          grayCss,
          css`
            grid-row: 1;
            padding-right: 40px;
          `,
        ]}
      >
        {dayTitle(corner.menuDate)} {corner.mealName} {corner.cornerName}
      </p>
      {main && hasHeart(main.id) && (
        <div
          css={css`
            grid-row: 2;
            grid-column: 2 !important;
            margin-left: 8px;
          `}
        >
          {heart(main.id, main.name, 'title')}
        </div>
      )}
      {main && (
        <p
          css={[
            grayCss,
            css`
              grid-row: 3;
            `,
          ]}
        >
          {timesText}
        </p>
      )}
      {member.canTry && items.some(({ id }) => hasHeart(id)) && (
        <p
          css={[
            grayCss,
            css`
              grid-row: 4;
              margin-top: 12px;
              svg {
                width: 13px;
                height: 13px;
                margin: 0 1px;
                vertical-align: -1px;
                fill: none;
                stroke: currentColor;
                stroke-width: 2.4;
              }
            `,
          ]}
        >
          또 먹고 싶은 메뉴에{' '}
          <span role="img" aria-label="하트">
            <Heart />
          </span>
          를 눌러 주세요
        </p>
      )}
      {others.length > 0 && (
        <section
          css={css`
            grid-row: 5;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid var(--color_02);
          `}
        >
          <h3
            css={[
              grayCss,
              css`
                font-weight: var(--font_weight_bold);
              `,
            ]}
          >
            함께 나오는 메뉴
          </h3>
          <ul
            css={css`
              display: flex;
              flex-wrap: wrap;
              column-gap: 12px;
              margin: 4px -8px 0;
            `}
          >
            {others.map(({ id, name }, index) => (
              <li
                key={index}
                css={css`
                  max-width: 100%;
                `}
              >
                {hasHeart(id) ? (
                  heart(id, name, 'side')
                ) : (
                  <span
                    css={css`
                      display: flex;
                      align-items: center;
                      min-height: 44px;
                      padding: 0 8px;
                      font-size: var(--font_size_14);
                    `}
                  >
                    {name}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        css={css`
          /* 메뉴가 많아 창을 내려도 오른쪽 위에 남는다. 글의 자리는 차지하지 않는다 */
          position: sticky;
          z-index: 1;
          top: ${isMobile ? -18 : -22}px;
          grid-row: 1 / 6;
          align-self: start;
          justify-self: end;
          margin: ${isMobile ? '-18px -14px -26px 0' : '-22px -22px -22px 0'};
          display: flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: var(--background_color_02);
          cursor: pointer;
        `}
      >
        <img src="/icClose.svg" alt="" width={36} height={36} />
      </button>
    </CommunityDialog>
  );
};

export default CornerDetail;
