// 맨 윗줄 나팔 아이콘(안 본 새 글이 있으면 점). PC 는 누르면 최근 공지 3개 창 (SCR-NOTICE-0002, 2-6)
import { css } from '@emotion/react';
import { ChevronRight, Pin } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { NoticesState } from '../../hooks/useNotices';
import { dotDate } from '../../utils/briefing';
import { isNewNotice, recentNotices } from '../../utils/noticeSeen';
import ErrorNotice from '../common/ErrorNotice';

export const BellIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M4 10.5v3a1 1 0 0 0 1 1h2.5L16 19V5L7.5 9.5H5a1 1 0 0 0-1 1z"
      fill="none"
      stroke="#333333"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M8 14.5l1.2 4.5h2.3"
      fill="none"
      stroke="#333333"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 9.5a3 3 0 0 1 0 5"
      fill="none"
      stroke="#333333"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

/** 44×44 나팔 버튼의 겉모양 */
export const bellButtonCss = css`
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: var(--radius_widget);
  background: none;
  cursor: pointer;
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 2px;
  }
`;

export const NewChip = () => (
  <span
    css={css`
      flex: none;
      font-size: var(--font_size_12);
      font-weight: var(--font_weight_bold);
      line-height: 20px;
      color: var(--color_01_text);
    `}
  >
    NEW
  </span>
);

/** 상단 고정 표시: 날짜 옆의 작은 선 핀. 색은 NEW 만 쓴다 */
export const PinMark = () => (
  <Pin
    size={14}
    strokeWidth={2}
    role="img"
    aria-label="상단 고정"
    css={css`
      flex: none;
      color: var(--color_05);
    `}
  />
);

/** 날짜와 핀 */
export const noticeDateCss = css`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--font_size_12);
  color: var(--color_05);
`;

/** 이용자 목록의 고정 묶음: 옅은 회색 바탕, 사이는 흰 선, 묶음의 끝은 회색 선 */
export const pinnedCss = (last: boolean) => css`
  border-bottom: 1px solid var(${last ? '--color_03' : '--background_color_02'});
  background: var(--color_02);
`;

const Dot = () => (
  <span
    css={css`
      position: absolute;
      top: 9px;
      right: 9px;
      box-sizing: border-box;
      width: 8px;
      height: 8px;
      border: 2px solid var(--background_color_02);
      border-radius: 50%;
      background: var(--color_01);
    `}
  />
);

const bellLabel = (hasUnread: boolean) => (hasUnread ? '공지사항, 새 글 있음' : '공지사항');

/** 모바일: 누르면 바로 공지사항 */
export const MobileBell = ({ notices }: { notices: NoticesState }) => (
  <button
    type="button"
    aria-label={bellLabel(notices.hasUnread)}
    aria-haspopup="dialog"
    onClick={() => notices.openList()}
    css={[
      bellButtonCss,
      css`
        border-radius: 0;
      `,
    ]}
  >
    <BellIcon />
    {notices.hasUnread && <Dot />}
  </button>
);

/** 창이 잠깐 비거나 실패해도 같은 자리에서 알린다 */
export const NoticeStatus = ({ notices }: { notices: NoticesState }) => {
  if (notices.isError)
    return (
      <div
        css={css`
          padding: 12px;
        `}
      >
        <ErrorNotice plain onRetry={() => notices.refetch()} />
      </div>
    );
  if (!notices.isPending && notices.notices.length === 0)
    return (
      <p
        css={css`
          padding: 32px 20px;
          font-size: var(--font_size_14);
          text-align: center;
          color: var(--color_05);
        `}
      >
        등록된 공지가 없어요
      </p>
    );
  return null;
};

/** PC: 누르면 바로 아래에 최근 공지 3개와 [전체보기]. 창 밖을 누르거나 ESC 면 닫힌다 */
const NoticeBell = ({ notices }: { notices: NoticesState }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const open = notices.view?.kind === 'popup';
  const { close } = notices;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  return (
    <div
      ref={wrapRef}
      css={css`
        position: relative;
      `}
    >
      <button
        type="button"
        aria-label={bellLabel(notices.hasUnread)}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={notices.togglePopup}
        css={[
          bellButtonCss,
          css`
            &:hover {
              background: var(--background_color_01);
            }
          `,
        ]}
      >
        <BellIcon />
        {notices.hasUnread && <Dot />}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="최근 공지"
          css={css`
            position: absolute;
            top: 56px;
            right: -8px;
            z-index: 60;
            box-sizing: border-box;
            width: 360px;
            padding: 8px 0;
            border: var(--border_default);
            border-radius: var(--radius_widget);
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
            text-align: left;
          `}
        >
          <div
            css={css`
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 10px 16px 12px 20px;
              border-bottom: 1px solid var(--color_02);
            `}
          >
            <p
              css={css`
                font-size: var(--font_size_16);
                font-weight: var(--font_weight_bold);
                color: var(--color_06);
              `}
            >
              공지사항
            </p>
            <button
              type="button"
              onClick={() => notices.openList()}
              css={css`
                display: inline-flex;
                align-items: center;
                gap: 2px;
                min-height: 24px;
                padding: 4px;
                border: 0;
                background: none;
                font-family: inherit;
                font-size: 13px;
                color: var(--color_05);
                cursor: pointer;
                &:hover {
                  color: var(--color_06);
                }
              `}
            >
              전체보기
              <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <NoticeStatus notices={notices} />
          {recentNotices(notices.notices).map(
            ({ noticeId, title, createdDate, pinnedYn }, i, shown) => (
              <button
                key={noticeId}
                type="button"
                onClick={() => notices.openList(noticeId)}
                css={[
                  css`
                    box-sizing: border-box;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    width: 100%;
                    padding: 12px 20px;
                    border: 0;
                    background: none;
                    font-family: inherit;
                    text-align: left;
                    cursor: pointer;
                    &:hover {
                      background: var(--background_color_01);
                    }
                  `,
                  pinnedYn === 'Y' && pinnedCss(shown[i + 1]?.pinnedYn !== 'Y'),
                ]}
              >
                <span
                  css={css`
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                  `}
                >
                  <span
                    css={css`
                      overflow: hidden;
                      text-overflow: ellipsis;
                      white-space: nowrap;
                      font-size: var(--font_size_14);
                      color: var(--color_06);
                    `}
                  >
                    {title}
                  </span>
                  <span css={noticeDateCss}>
                    {dotDate(createdDate)}
                    {pinnedYn === 'Y' && <PinMark />}
                  </span>
                </span>
                {isNewNotice(createdDate) && <NewChip />}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
};

export default NoticeBell;
