// SCR-MENU-0008 메뉴 상세. 시안 Proposal-detail, MobileP-detail 의 창 그대로 (REQ-0001 ~ REQ-0003)
// 사진이 있으면 시안 Photo-detail, PhotoM-detail (사진 올리기 REQ-0005, REQ-0006)
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { CornerKey, fetchMenuHistory } from '../../api/communityApi';
import { useMemberAction } from '../../hooks/useCommunity';
import { CornerLike } from '../../hooks/useCornerLikes';
import { useMenuLikes } from '../../hooks/useMenuLikes';
import { useRestaurant } from '../../pages/Restaurant/RestaurantGate';
import { BoardDetail, isMainCorner } from '../../utils/menuSections';
import MenuPhoto from '../common/MenuPhoto';
import CommunityDialog from '../community/CommunityDialog';
import LikeButton from '../community/LikeButton';
import PhotoViewer from './PhotoViewer';
import ThumbButton from './ThumbButton';
import { showName } from './WeekMenuBoard';

const side = isMobile ? 20 : 28;
/** 모바일 창 맨 위의 손잡이와 X가 있는 줄. X의 아래까지다 */
const barHeight = 60;

const dialogCss = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 0 0 ${isMobile ? 20 : 28}px;
  line-height: 1;
  ${isMobile
    ? 'max-height: 86%; box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.18);'
    : 'width: 440px; &::backdrop { background: rgba(0, 0, 0, 0.7); }'}
  /* 창 안에 뜨는 알림은 뺀다. :where 가 없으면 아래 것들의 margin 을 덮는다 */
  & > :where(:not([role='status'])) {
    grid-column: 1;
    margin: 0 ${side}px;
  }
  /* 사진 위에 뜬다. 한 칸에만 두면 스크롤할 때 따라오지 않는다 */
  & > [data-sheet-bar] {
    grid-row: 1 / 8;
    align-self: start;
    height: ${barHeight}px;
    margin: 0;
  }
  /* 코너 이름. 아래 선으로 메뉴와 나눈다 */
  & > h2 {
    grid-row: 3;
    touch-action: auto;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px ${isMobile ? 8 : 10}px;
    margin-top: ${isMobile ? 12 : 16}px;
    padding: 0 0 ${isMobile ? 12 : 16}px;
    border-bottom: 1px solid var(--color_02);
    font-size: var(--font_size_24);
    line-height: 1.3;
    color: var(--color_06);
    overflow-wrap: anywhere;
    span {
      font-size: var(--font_size_14);
      font-weight: 400;
      color: var(--color_05);
    }
  }
  /* 사진 위에서는 줄의 바탕을 비우고, 밝고 어두운 사진 모두에서 손잡이가 보이게 그림자를 둔다 */
  &:has(> [data-photo]) > [data-sheet-bar] {
    background: none;
    &::before {
      background: #fff;
      box-shadow:
        0 0 0 1px rgba(0, 0, 0, 0.2),
        0 1px 3px rgba(0, 0, 0, 0.35);
    }
  }
`;

const closeCss = css`
  position: sticky;
  z-index: 1;
  top: 6px;
  grid-row: 1 / 8;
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
  -webkit-tap-highlight-color: transparent;
  &:focus-visible {
    outline: 2px solid var(--color_06);
  }
`;

const photoCss = css`
  grid-row: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${isMobile ? 10 : 12}px;
  height: ${isMobile ? 150 : 200}px;
  ${isMobile ? `margin-top: ${barHeight}px; border-radius: var(--radius_mobile);` : 'margin: 0;'}
  background: var(--color_02);
  font-size: ${isMobile ? '13px' : 'var(--font_size_14)'};
  color: var(--color_05);
  img {
    opacity: 0.55;
  }
`;

/* 사진은 창 폭을 꽉 채우고 맨 위에 붙는다. 불러오는 동안에도 4:3 회색 자리를 잡는다 */
const photoFrameCss = css`
  grid-row: 2;
  && {
    margin: 0;
  }
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  cursor: zoom-in;
  -webkit-tap-highlight-color: transparent;
  &:disabled {
    cursor: default;
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;

const photoFillCss = css`
  width: 100%;
  height: 100%;
  font-size: ${isMobile ? '13px' : 'var(--font_size_14)'};
`;

/* 사진 위의 X. 흰 동그라미 위에 그린다 */
const photoCloseCss = css`
  &::before {
    content: '';
    position: absolute;
    inset: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.92);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
  }
  svg {
    position: relative;
  }
`;

const sectionTitleCss = css`
  font-size: ${isMobile ? '13px' : 'var(--font_size_14)'};
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
`;

const mainBoxCss = css`
  display: flex;
  margin-top: ${isMobile ? 10 : 12}px;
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
  color: var(--color_01_text);
`;

/** '2026-12-28' → '월요일(28)' */
const dayTitle = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${'일월화수목금토'[new Date(y, m - 1, d).getDay()]}요일(${d})`;
};

interface CornerDetailProps {
  corner: CornerKey;
  /** 식단표의 엄지와 같은 것 */
  cornerLike: CornerLike;
  detail: BoardDetail;
  newTagIds: number[];
  member: ReturnType<typeof useMemberAction>;
  onClose: () => void;
}

const CornerDetail = ({
  corner,
  cornerLike,
  detail,
  newTagIds,
  member,
  onClose,
}: CornerDetailProps) => {
  const { restaurant, notify } = useRestaurant();
  const mainId = useId();
  const photoUrl = detail.menuDetailsImgUrl;
  // 주소로 기억해, 창이 열린 채 사진이 바뀌면 다시 불러온다
  const [failedUrl, setFailedUrl] = useState<string>();
  const [viewing, setViewing] = useState(false);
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

  const timesOf = (id: number | null) =>
    history.data?.find(({ menuItemId }) => menuItemId === id)?.recentCount;
  const blockedOf = (id: number | null) => {
    if (member.blocked) return member.blocked;
    return id === null ? '좋아요를 남길 수 없는 메뉴예요' : undefined;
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
  // 누를 수 있는 사람에게는 버튼이 다 말해 준다
  const hint =
    member.blocked ??
    (member.status === 'guest' ? '추천과 좋아요는 로그인 후 남길 수 있어요' : undefined);

  return (
    <>
      <CommunityDialog
        title={
          <>
            {corner.cornerName}
            <span>
              {dayTitle(corner.menuDate)} · {corner.mealName}
            </span>
          </>
        }
        onClose={onClose}
        describedBy={mainId}
        css={dialogCss}
      >
        {!isMobile && (
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            css={[closeCss, photoUrl && photoCloseCss]}
          >
            {photoUrl ? (
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <path
                  d="M6 6 L14 14 M14 6 L6 14"
                  stroke="var(--color_06)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <img src="/icClose.svg" alt="" width={36} height={36} />
            )}
          </button>
        )}
        {!photoUrl ? (
          <div css={photoCss}>
            <img src="/icMain.png" alt="" width={isMobile ? 40 : 46} height={isMobile ? 46 : 52} />
            <span>메뉴 사진 준비중</span>
          </div>
        ) : (
          <button
            type="button"
            data-photo
            disabled={photoUrl === failedUrl}
            // 못 불러왔으면 안의 글을 읽어 준다
            aria-label={
              photoUrl === failedUrl ? undefined : `${corner.cornerName} 코너 사진 전체 보기`
            }
            onClick={() => setViewing(true)}
            css={photoFrameCss}
          >
            <MenuPhoto
              labeled
              src={photoUrl}
              alt=""
              onFail={() => setFailedUrl(photoUrl)}
              css={photoFillCss}
            />
          </button>
        )}
        {main && (
          <section
            css={css`
              grid-row: 4;
              margin-top: ${isMobile ? 16 : 20}px;
            `}
          >
            <h3 css={sectionTitleCss}>메인 메뉴</h3>
            <div id={mainId} css={mainBoxCss}>
              {heart(main, 'main')}
            </div>
            <div
              css={css`
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-top: ${isMobile ? 10 : 12}px;
              `}
            >
              {isNew && <span css={[chipCss, newChipCss]}>새 메뉴</span>}
              {/* 번호가 없는 메뉴는 나온 횟수를 알 수 없다. 새 메뉴에 "처음 나오는 메뉴"는 같은 말이라 뺀다 */}
              {history.data && main.id !== null && (times !== undefined || !isNew) && (
                <span css={chipCss}>
                  {times === undefined ? '처음 나오는 메뉴' : `최근 3개월 ${times}회 제공`}
                </span>
              )}
              <span css={chipCss}>칼로리 정보 준비중</span>
            </div>
          </section>
        )}
        {others.length > 0 && (
          <section
            css={css`
              grid-row: 5;
              margin-top: ${isMobile ? 20 : 24}px;
              padding-top: ${isMobile ? 16 : 20}px;
              border-top: 1px solid var(--color_02);
            `}
          >
            <h3 css={sectionTitleCss}>함께 나오는 메뉴</h3>
            <ul
              css={css`
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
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
        <div
          css={css`
            grid-row: 6;
            margin-top: ${isMobile ? 20 : 24}px;
          `}
        >
          <ThumbButton corner={corner} like={cornerLike} />
        </div>
        {hint && (
          <p
            css={css`
              grid-row: 7;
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
      {/* 상세 창 안에 두면 사진을 만진 것이 상세를 쓸어내린다 */}
      {viewing && photoUrl && (
        <PhotoViewer
          src={photoUrl}
          alt={`${corner.cornerName} 코너 사진`}
          onClose={() => setViewing(false)}
        />
      )}
    </>
  );
};

export default CornerDetail;
