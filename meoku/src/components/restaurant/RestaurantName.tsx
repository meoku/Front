import { css, keyframes } from '@emotion/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PublicRestaurant } from '../../api/publicApi';
import { usePopupBack } from '../../hooks/usePopupBack';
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

const slideUp = keyframes`
  from { transform: translateY(100%); }
`;

interface SheetProps {
  currentCode: string;
  onClose: () => void;
}

/** 모바일: 아래에서 올라오는 창. 390×308 고정 */
const SearchSheet = ({ currentCode, onClose }: SheetProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  usePopupBack(onClose);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="다른 식당 찾기"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // 어두운 곳을 누르면 닫는다. 창 안쪽은 아래 div 가 덮고 있다
      onClick={(e) => e.target === e.currentTarget && onClose()}
      css={css`
        box-sizing: border-box;
        width: 100%;
        max-width: none;
        height: 308px;
        margin: auto 0 0;
        padding: 0;
        border: 0;
        border-radius: 15px 15px 0 0;
        background: var(--background_color_02);
        &::backdrop {
          background: rgba(0, 0, 0, 0.5);
        }
        @media (prefers-reduced-motion: no-preference) {
          animation: ${slideUp} 0.2s ease-out;
        }
      `}
    >
      <div
        css={css`
          box-sizing: border-box;
          height: 100%;
          padding: 12px 20px 20px;
        `}
      >
        <div
          aria-hidden="true"
          css={css`
            width: 36px;
            height: 4px;
            margin: 0 auto 14px;
            border-radius: 2px;
            background: var(--color_03);
          `}
        />
        <h2
          css={css`
            margin-bottom: 16px;
            font-size: var(--font_size_16);
            font-weight: var(--font_weight_bold);
            line-height: 16px;
            text-align: center;
            color: var(--color_06);
          `}
        >
          다른 식당 찾기
        </h2>
        <RestaurantSearch currentCode={currentCode} onPick={onClose} />
        <button
          type="button"
          onClick={onClose}
          css={css`
            width: 100%;
            height: 44px;
            margin-top: 16px;
            border: 0;
            border-radius: var(--radius_mobile_sm);
            background: var(--color_02);
            font-family: inherit;
            font-size: var(--font_size_14);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
            cursor: pointer;
          `}
        >
          닫기
        </button>
      </div>
    </dialog>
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
          <SearchSheet currentCode={addressCode} onClose={close} />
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
