import { css } from '@emotion/react';
import { ChevronDown } from 'lucide-react';
import { ComponentProps, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PublicRestaurant } from '../../api/publicApi';
import CommunityDialog from '../community/CommunityDialog';
import RestaurantSearch from './RestaurantSearch';

/** 검색 창의 겉모양. 식당 고르기 화면도 같은 창을 쓴다. 400×200 고정 */
export const searchBoxCss = css`
  box-sizing: border-box;
  width: 400px;
  height: 200px;
  padding: 16px;
  border: var(--border_default);
  border-radius: var(--radius_widget);
  background: var(--background_color_02);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
`;

interface SheetProps extends ComponentProps<typeof RestaurantSearch> {
  title?: string;
  onClose: () => void;
}

/** 모바일: 아래에서 올라오는 창. 높이 248 고정 */
export const SearchSheet = ({ title = '다른 식당 찾기', onClose, ...search }: SheetProps) => {
  const areaRef = useRef<HTMLDivElement>(null);
  // 창은 처음 열릴 때 맨 앞의 X에 초점을 주므로 검색 칸으로 옮긴다
  useLayoutEffect(() => areaRef.current?.querySelector('input')?.focus(), []);

  return (
    <CommunityDialog
      title={title}
      onClose={onClose}
      css={css`
        height: 248px;
        & > h2 {
          margin-bottom: 10px;
        }
      `}
    >
      <div ref={areaRef}>
        <RestaurantSearch {...search} />
      </div>
    </CommunityDialog>
  );
};

interface RestaurantNameProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 1곳뿐이면 false. 이름만 보이고 눌리지 않는다 (BR-RESTAURANT-0005) */
  canSwitch: boolean;
  mobile?: boolean;
}

/** 식당 이름. PC는 탭 줄 오른쪽 끝, 모바일은 로고 옆. 누르면 그 자리에서 다른 식당을 찾는다 (design-spec.md 7절) */
const RestaurantName = ({ restaurant, canSwitch, mobile = false }: RestaurantNameProps) => {
  const { restaurantName, addressCode } = restaurant;
  const [open, setOpen] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // PC 창은 바깥을 누르면 닫힌다
  useEffect(() => {
    if (!open || mobile) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!areaRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, mobile]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const titleCss = css`
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    height: ${mobile ? 22 : 28}px;
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    font-size: ${mobile ? 14 : 18}px;
    font-weight: var(--font_weight_bold);
    line-height: ${mobile ? 22 : 28}px;
    color: var(--color_06);
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    svg {
      flex: none;
      color: var(--color_05);
    }
  `;

  return (
    <div
      ref={areaRef}
      onKeyDown={(e) => {
        if (open && !mobile && e.key === 'Escape') close();
      }}
      css={css`
        position: relative;
        display: flex;
        min-width: 0;
        h1 {
          min-width: 0;
        }
      `}
    >
      <h1>
        {canSwitch ? (
          <button
            ref={buttonRef}
            type="button"
            title={restaurantName}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            css={[
              titleCss,
              css`
                position: relative;
                cursor: pointer;
                /* 보이는 크기는 그대로 두고 누르는 곳만 44로 넓힌다 */
                ${mobile && "&::before { content: ''; position: absolute; inset: -11px 0; }"}
              `,
            ]}
          >
            <span>{restaurantName}</span>
            <ChevronDown size={mobile ? 14 : 16} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : (
          <div title={restaurantName} css={titleCss}>
            <span>{restaurantName}</span>
          </div>
        )}
      </h1>
      {open &&
        (mobile ? (
          <SearchSheet currentCode={addressCode} onPick={close} onClose={close} />
        ) : (
          <div
            role="dialog"
            aria-label="다른 식당 찾기"
            css={[
              searchBoxCss,
              css`
                position: absolute;
                z-index: 60;
                top: 44px;
                right: 0;
              `,
            ]}
          >
            <RestaurantSearch currentCode={addressCode} autoFocus onPick={close} />
          </div>
        ))}
    </div>
  );
};

export default RestaurantName;
