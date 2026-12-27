// SCR-MENU-0008 메뉴 상세. 시안 Proposal-detail, MobileP-detail 의 창 그대로 (REQ-0002, REQ-0003)
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { isMobile } from 'react-device-detect';
import { CornerKey, fetchMenuHistory } from '../../api/communityApi';
import icNewTag from '../../assets/icNewTag.svg';
import { useMemberAction } from '../../hooks/useCommunity';
import { useMenuLikes } from '../../hooks/useMenuLikes';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { formatDate } from '../../utils/dateUtils';
import { BoardDetail, isMainCorner } from '../../utils/menuSections';
import CommunityDialog from '../community/CommunityDialog';
import LikeButton from '../community/LikeButton';
import { showName } from './WeekMenuBoard';

const side = isMobile ? 20 : 28;

const dialogCss = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: ${isMobile ? '8px 0 20px' : '0 0 28px'};
  line-height: 1;
  ${isMobile
    ? 'max-height: 86%; box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.18);'
    : 'width: 440px; &::backdrop { background: rgba(0, 0, 0, 0.7); }'}
  /* 창 안에 뜨는 알림은 뺀다. :where 가 없으면 아래 것들의 margin 을 덮는다 */
  & > :where(:not([role='status'])) {
    grid-column: 1;
    margin: 0 ${side}px;
  }
  & > h2 {
    grid-row: 4;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: ${isMobile ? 8 : 10}px;
    font-size: ${isMobile ? 'var(--font_size_20)' : 'var(--font_size_24)'};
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
`;

const handleCss = css`
  position: relative;
  grid-row: 1;
  justify-self: center;
  width: 36px;
  height: 4px;
  margin: 4px 0 14px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: var(--color_03);
  /* 보이는 것보다 넓게 눌린다 */
  &::after {
    content: '';
    position: absolute;
    inset: -12px -60px -14px;
  }
`;

const closeCss = css`
  position: sticky;
  z-index: 1;
  top: 6px;
  grid-row: 1 / 9;
  align-self: start;
  justify-self: end;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin: 6px 6px 0 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
`;

const photoCss = css`
  grid-row: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${isMobile ? 10 : 12}px;
  height: ${isMobile ? 150 : 200}px;
  ${isMobile ? 'border-radius: var(--radius_mobile);' : 'margin: 0;'}
  background: var(--color_02);
  font-size: ${isMobile ? '13px' : 'var(--font_size_14)'};
  color: var(--color_05);
  img {
    opacity: 0.55;
  }
`;

const chipCss = css`
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--color_02);
  font-size: var(--font_size_11);
  font-weight: 500;
  color: var(--color_05);
`;

const newChipCss = css`
  border: 1px solid var(--color_01);
  background: var(--background_color_02);
  color: var(--color_01);
`;

/** '2026-12-28' → '월요일(28)' */
const dayTitle = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${'일월화수목금토'[new Date(y, m - 1, d).getDay()]}요일(${d})`;
};

interface CornerDetailProps {
  corner: CornerKey;
  detail: BoardDetail;
  newTagIds: number[];
  member: ReturnType<typeof useMemberAction>;
  onClose: () => void;
}

const CornerDetail = ({ corner, detail, newTagIds, member, onClose }: CornerDetailProps) => {
  const { restaurant, notify } = useRestaurant();
  const metaId = useId();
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
  // 오늘까지 한 번이라도 나온 메뉴만 누를 수 있다 (BR-COMMUNITY-0020)
  const blockedOf = (id: number | null) => {
    if (member.blocked) return member.blocked;
    if (id === null) return '좋아요를 남길 수 없는 메뉴예요';
    if (!served && history.data && timesOf(id) === undefined)
      return '식단에 나온 뒤에 누를 수 있어요';
    return undefined;
  };
  const heart = ({ id, name }: (typeof items)[number], variant: 'main' | 'side') => {
    const blocked = blockedOf(id);
    const { count, liked } = id === null ? { count: 0, liked: false } : likes.get(id);
    return (
      <LikeButton
        variant={variant}
        name={name}
        count={likes.counted ? count : undefined}
        liked={liked}
        onToggle={blocked || id === null ? () => notify(`${blocked}.`) : likes.onPress(id)}
      />
    );
  };

  const [main, ...others] = items;
  const times = main && timesOf(main.id);
  const isNew = isMainCorner(detail) && typeof main?.id === 'number' && newTagIds.includes(main.id);
  const mainLiked = typeof main?.id === 'number' && likes.get(main.id).liked;
  const hint =
    (main && blockedOf(main.id)) ??
    (member.status === 'guest'
      ? '좋아요는 로그인 후 남길 수 있어요'
      : mainLiked
        ? '좋아요한 메뉴에 담겼어요'
        : '마음에 들면 좋아요를 눌러 주세요');

  return (
    <CommunityDialog
      title={
        <>
          {isNew && <img src={icNewTag} alt="NEW" width={18} height={18} />}
          <span>{main?.name ?? corner.cornerName}</span>
        </>
      }
      onClose={onClose}
      describedBy={metaId}
      css={dialogCss}
    >
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        css={isMobile ? handleCss : closeCss}
      >
        {!isMobile && <img src="/icClose.svg" alt="" width={36} height={36} />}
      </button>
      <div css={photoCss}>
        <img src="/icMain.png" alt="" width={isMobile ? 40 : 46} height={isMobile ? 46 : 52} />
        <span>메뉴 사진 준비중</span>
      </div>
      <p
        id={metaId}
        css={css`
          grid-row: 3;
          margin-top: ${isMobile ? 18 : 24}px;
          font-size: ${isMobile ? 'var(--font_size_12)' : 'var(--font_size_14)'};
          color: var(--color_05);
        `}
      >
        {dayTitle(corner.menuDate)} · {corner.mealName} · {corner.cornerName}
      </p>
      {main && (
        <div
          css={css`
            grid-row: 5;
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: ${isMobile ? 10 : 12}px;
          `}
        >
          {isNew && <span css={[chipCss, newChipCss]}>새 메뉴</span>}
          {/* 번호가 없는 메뉴는 나온 횟수를 알 수 없다 */}
          {history.data && main.id !== null && (
            <span css={chipCss}>
              {times === undefined ? '처음 나오는 메뉴' : `최근 3개월 ${times}회 제공`}
            </span>
          )}
          <span css={chipCss}>칼로리 정보 준비중</span>
        </div>
      )}
      {others.length > 0 && (
        <section
          css={css`
            grid-row: 6;
            margin-top: ${isMobile ? 20 : 24}px;
            padding-top: ${isMobile ? 16 : 20}px;
            border-top: 1px solid var(--color_02);
          `}
        >
          <h3
            css={css`
              font-size: ${isMobile ? '13px' : 'var(--font_size_14)'};
              font-weight: var(--font_weight_bold);
              color: var(--color_05);
            `}
          >
            함께 나오는 메뉴
          </h3>
          <ul
            css={css`
              display: flex;
              flex-wrap: wrap;
              gap: ${isMobile ? 6 : 8}px;
              margin-top: ${isMobile ? 10 : 12}px;
            `}
          >
            {others.map((item, index) => (
              <li
                key={index}
                css={css`
                  display: flex;
                  max-width: 100%;
                `}
              >
                {heart(item, 'side')}
              </li>
            ))}
          </ul>
        </section>
      )}
      {main && (
        <div
          css={css`
            grid-row: 7;
            margin-top: ${isMobile ? 20 : 24}px;
          `}
        >
          {heart(main, 'main')}
        </div>
      )}
      {main && (
        <p
          css={css`
            grid-row: 8;
            margin-top: 10px;
            text-align: center;
            font-size: var(--font_size_12);
            color: var(--color_05);
          `}
        >
          {hint}
        </p>
      )}
    </CommunityDialog>
  );
};

export default CornerDetail;
