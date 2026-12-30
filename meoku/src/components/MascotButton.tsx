// 떠 있는 먹구 버튼과 공지 말풍선. RestaurantGate 에 한 번만 두어 식당 아래의 모든 화면에 붙는다
import { css, Global } from '@emotion/react';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { useLocation, useNavigate } from 'react-router-dom';
import { PublicNotice, PublicRestaurant } from '../api/publicApi';
import meokuFloatingButton from '../assets/meoku_floating_button.png';
import { useNotices } from '../hooks/useNotices';
import { usePopupBack } from '../hooks/usePopupBack';
import { BUBBLE_WIDTH, isBubbleClosed, isSameBubble, rememberBubbleClosed } from '../utils/bubble';
import { isEnded, seoulToday } from '../utils/noticeEnd';
import { restaurantTabs } from '../utils/restaurantTabs';
import ServicePrepareModal from './modal/ServicePrepareModal';
import { srOnlyCss } from './admin/guideStyles';
import BubbleText from './notice/BubbleText';
import { BellIcon } from './notice/NoticeBell';
import NoticeSheet from './notice/NoticeSheet';

const SIZE = isMobile ? 48 : 56;
const BOTTOM = isMobile ? 20 : 50;
const MENU_WIDTH = 180;

/** PC 는 본문(1200) 오른쪽 바깥, 창이 좁으면 오른쪽 끝에서 20 안쪽 */
const leftOf = (width: number) =>
  isMobile ? `calc(100% - ${width + 20}px)` : `min(50% + 610px, 100% - ${width + 20}px)`;

/** 글을 적는 화면과, 휴대폰에서 댓글 칸이 아래에 붙은 글 보기. 글과 [등록]을 가리지 않게 숨긴다 */
const isWriting = (pathname: string) =>
  (isMobile ? /\/board\/[^/]+(\/edit)?\/?$/ : /\/board\/(new|[^/]+\/edit)\/?$/).test(pathname);
const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches(
    'textarea, [contenteditable="true"], input:not([type=checkbox], [type=radio], [type=button], [type=submit])',
  );

const itemCss = css`
  position: absolute;
  width: ${MENU_WIDTH}px;
  left: ${leftOf(MENU_WIDTH)};
  box-sizing: border-box;
  border: 0;
  background: var(--background_color_02);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  font-family: inherit;
  font-size: var(--font_size_14);
  color: var(--color_06);
  pointer-events: auto;
`;

const MascotButton = ({ restaurant }: { restaurant: PublicRestaurant }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const notices = useNotices(restaurant.addressCode);
  const [menuOpen, setMenuOpen] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [typing, setTyping] = useState(false);
  const [bubbleButton, setBubbleButton] = useState<HTMLButtonElement | null>(null);
  const [bubbleHeight, setBubbleHeight] = useState(0);
  const [closed, setClosed] = useState<PublicNotice | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  usePopupBack(() => setMenuOpen(false), menuOpen);

  // 적는 동안 숨긴다. [등록]을 누르는 사이에 나타나 가로채지 않게 조금 뒤에 돌아온다
  useEffect(() => {
    let timer = 0;
    const onFocus = (e: FocusEvent) => {
      window.clearTimeout(timer);
      if (isTextField(e.target)) setTyping(true);
      else timer = window.setTimeout(() => setTyping(false), 300);
    };
    const onBlur = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTyping(isTextField(document.activeElement)), 300);
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    // 적던 칸이 화면과 함께 사라지면 Safari 는 focusout 을 보내지 않는다
    setTyping(isTextField(document.activeElement));
  }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // 글꼴이 늦게 오거나 화면을 돌리면 말풍선 높이가 그린 뒤에 바뀐다
  useEffect(() => {
    if (!bubbleButton) return;
    const observer = new ResizeObserver(() =>
      setBubbleHeight(bubbleButton.parentElement!.offsetHeight),
    );
    observer.observe(bubbleButton.parentElement!);
    return () => observer.disconnect();
  }, [bubbleButton]);

  const hidden = isWriting(pathname) || typing;
  const bubble = notices.notices.find(({ bubbleYn }) => bubbleYn === 'Y');
  const showBubble =
    bubble !== undefined &&
    !(closed && isSameBubble(bubble, closed) && !isEnded(closed.endDate, seoulToday())) &&
    !isBubbleClosed(bubble);
  const closeBubble = () => {
    if (!bubble) return;
    rememberBubbleClosed(bubble);
    setClosed(bubble);
    // 누른 버튼이 사라지므로 초점을 먹구로 옮긴다. 공지 창을 닫아도 여기로 돌아온다
    buttonRef.current?.focus();
  };

  const prepare = () => {
    setMenuOpen(false);
    setPreparing(true);
  };
  const suggestionTo = restaurantTabs(restaurant).find(({ key }) => key === 'suggestion')?.to;
  const items = [
    {
      text: '원하는 메뉴 제안하기',
      // 끈 식당이면 준비 중 창이 뜬다
      onClick: () => {
        if (!suggestionTo) return prepare();
        setMenuOpen(false);
        if (pathname === suggestionTo) window.scrollTo({ top: 0 });
        else navigate(suggestionTo);
      },
    },
    { text: '맛집지도', onClick: prepare },
    { text: 'AI추천', onClick: prepare },
  ];
  const itemHeight = isMobile ? 44 : 56;
  const itemStep = isMobile ? 52 : 66;
  const itemBottom = (index: number) => SIZE + (isMobile ? 8 : 10) + index * itemStep;

  return (
    <>
      {!isWriting(pathname) && (
        // 끝까지 내리면 먹구와 말풍선이 아무것도 가리지 않게 맨 아래를 비운다 (SiteFooter)
        <Global
          styles={{ ':root': { '--mascot-space': showBubble ? `${98 + bubbleHeight}px` : '88px' } }}
        />
      )}
      {!hidden && (
        <div
          ref={boxRef}
          css={css`
            position: fixed;
            /* 모바일 메뉴 서랍과 그 창이 열리면 뒤로 간다 (MobileTopBar) */
            z-index: var(--mascot-layer, 10);
            right: 0;
            bottom: ${BOTTOM}px;
            left: 0;
            height: 0;
            pointer-events: none;
          `}
        >
          {menuOpen && (
            <>
              <p
                css={[
                  itemCss,
                  css`
                    bottom: ${itemBottom(items.length)}px;
                    margin: 0;
                    padding: 12px 16px;
                    border-radius: 12px;
                    line-height: 1.5;
                  `,
                ]}
              >
                오늘 메뉴가 별로인가요?
              </p>
              {items.map(({ text, onClick }, index) => (
                <button
                  key={text}
                  type="button"
                  onClick={onClick}
                  css={[
                    itemCss,
                    css`
                      bottom: ${itemBottom(index)}px;
                      height: ${itemHeight}px;
                      padding: 0;
                      border-radius: ${itemHeight / 2}px;
                      font-weight: var(--font_weight_medium);
                      cursor: pointer;
                      &:hover {
                        background: #f5f5f5;
                      }
                      &:focus-visible {
                        outline: 2px solid var(--color_06);
                        outline-offset: 2px;
                      }
                    `,
                  ]}
                >
                  {text}
                </button>
              ))}
            </>
          )}
          {showBubble && !menuOpen && (
            <div
              css={css`
                --bubble: var(--background_color_02);
                position: absolute;
                right: 0;
                bottom: ${SIZE + 16}px;
                left: 0;
                /* 말풍선과 꼬리의 그림자·색이 하나로 보인다 */
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
                &:has([data-bubble-open]:hover) {
                  --bubble: #f5f5f5;
                }
              `}
            >
              <div
                css={css`
                  display: flex;
                  justify-content: ${isMobile ? 'flex-end' : 'flex-start'};
                  margin: 0 20px;
                  /* PC: 먹구의 왼쪽 끝에서 시작하고, 자리가 모자라면 그만큼 왼쪽으로 온다 */
                  &::before {
                    content: '';
                    flex: 0 1 ${isMobile ? '0px' : 'calc(50% + 610px)'};
                  }
                `}
              >
                <div
                  css={css`
                    position: relative;
                    flex: none;
                    max-width: min(${BUBBLE_WIDTH}px, 100%);
                  `}
                >
                  {/* 낮은 화면에서는 위로 넘치지 않고 안에서 넘겨 본다. X는 늘 제자리에 있다 */}
                  <div
                    css={css`
                      max-height: calc(100vh - ${BOTTOM + SIZE + 32}px);
                      max-height: calc(100dvh - ${BOTTOM + SIZE + 32}px);
                      overflow-y: auto;
                      overscroll-behavior: contain;
                      border-radius: 12px;
                      background: var(--bubble);
                      pointer-events: auto;
                    `}
                  >
                    <button
                      type="button"
                      ref={setBubbleButton}
                      data-bubble-open
                      aria-haspopup="dialog"
                      onClick={() => {
                        closeBubble();
                        notices.openList(bubble.noticeId);
                      }}
                      css={css`
                        position: relative;
                        box-sizing: border-box;
                        display: block;
                        width: 100%;
                        padding: 14px 40px;
                        border: 0;
                        border-radius: 12px;
                        background: none;
                        font-family: inherit;
                        color: var(--color_06);
                        cursor: pointer;
                        &:focus-visible {
                          outline: 2px solid var(--color_06);
                          outline-offset: -2px;
                        }
                        > svg {
                          position: absolute;
                          top: 14.5px;
                          left: 12px;
                          width: 20px;
                          height: 20px;
                        }
                      `}
                    >
                      <BellIcon />
                      <span css={srOnlyCss}>공지: </span>
                      <BubbleText {...bubble} />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="말풍선 닫기"
                    onClick={closeBubble}
                    css={css`
                      position: absolute;
                      top: 2px;
                      right: 0;
                      pointer-events: auto;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      width: 44px;
                      height: 44px;
                      padding: 0;
                      border: 0;
                      background: none;
                      color: var(--color_05);
                      cursor: pointer;
                      &:focus-visible {
                        outline: 2px solid var(--color_06);
                        outline-offset: -6px;
                      }
                    `}
                  >
                    <X size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>
              {/* 꼬리는 말풍선이 화면 안으로 밀려도 늘 먹구의 가운데를 가리킨다 */}
              <span
                aria-hidden="true"
                css={css`
                  position: absolute;
                  bottom: -8px;
                  left: calc(${leftOf(SIZE)} + ${SIZE / 2 - 8}px);
                  width: 16px;
                  height: 8px;
                  background: var(--bubble);
                  clip-path: polygon(0 0, 100% 0, 50% 100%);
                `}
              />
            </div>
          )}
          <button
            ref={buttonRef}
            data-bottom-bar
            type="button"
            aria-label="먹구 메뉴"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            css={css`
              position: absolute;
              bottom: 0;
              left: ${leftOf(SIZE)};
              width: ${SIZE}px;
              height: ${SIZE}px;
              padding: 0;
              border: 0;
              border-radius: 50%;
              background: url(${meokuFloatingButton}) center / cover no-repeat;
              box-shadow: 0 3px 8px rgba(0, 0, 0, 0.2);
              pointer-events: auto;
              cursor: pointer;
              transition: transform 0.2s ease;
              &:hover {
                transform: scale(1.05);
              }
              &:active {
                transform: scale(0.95);
              }
              &:focus-visible {
                outline: 2px solid var(--color_06);
                outline-offset: 2px;
              }
            `}
          />
        </div>
      )}
      <ServicePrepareModal isOpen={preparing} onClose={() => setPreparing(false)} />
      {notices.view && <NoticeSheet notices={notices} mobile={isMobile} />}
    </>
  );
};

export default MascotButton;
