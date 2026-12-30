// 공지 목록: 누르면 내용이 펼쳐진다. PC 와 모바일 공지사항 창이 같이 쓴다
import { css } from '@emotion/react';
import { ChevronDown } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { useMoreFocus, useShown } from '../../hooks/useMore';
import { NoticesState } from '../../hooks/useNotices';
import { dotDate } from '../../utils/briefing';
import { isNewNotice } from '../../utils/noticeSeen';
import RichText from '../common/RichText';
import { buttonCss } from '../community/communityStyles';
import { NewChip, noticeDateCss, NoticeStatus, pinnedCss, PinMark } from './NoticeBell';

/** 글자 그대로, 줄바꿈 유지, 긴 단어도 화면을 넘지 않는다 */
const textCss = css`
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: keep-all;
`;

interface NoticeListProps {
  notices: NoticesState;
  /** 펼친 채로 보일 글 */
  initialOpen?: number;
  mobile?: boolean;
}

const NoticeList = ({ notices, initialOpen, mobile = false }: NoticeListProps) => {
  const [openId, setOpenId] = useState(initialOpen);

  // 20개씩. 말풍선이나 최근 공지에서 연 글이 밖이면 그 글까지
  const { shown, showMore } = useShown(
    notices.notices.findIndex(({ noticeId }) => noticeId === initialOpen),
  );
  const hasMore = notices.notices.length > shown;
  const keepFocus = useMoreFocus('[data-notice-row] > button', hasMore);

  // 고른 글이 보이게 내린다. 창은 이 목록보다 늦게 열리므로 열린 뒤에 옮긴다
  useLayoutEffect(() => {
    setOpenId(initialOpen);
    if (initialOpen === undefined) return;
    const frame = requestAnimationFrame(() =>
      document
        .querySelector(`[data-notice-row="${initialOpen}"]`)
        ?.scrollIntoView({ block: 'nearest' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [initialOpen]);

  const rows = notices.notices.map(
    ({ noticeId, title, content, createdDate, pinnedYn }, i, all) => {
      const expanded = openId === noticeId;
      const pinned = pinnedYn === 'Y';
      const lastPinned = pinned && all[i + 1]?.pinnedYn !== 'Y';
      const date = (
        <span
          css={[
            noticeDateCss,
            css`
              flex: none;
            `,
          ]}
        >
          {/* PC 는 날짜가 오른쪽에 줄을 맞추므로 핀이 앞에 온다 */}
          {pinned && !mobile && <PinMark />}
          {dotDate(createdDate)}
          {pinned && mobile && <PinMark />}
        </span>
      );
      const name = (
        <span
          css={[
            textCss,
            css`
              font-size: ${mobile ? 15 : 16}px;
              font-weight: var(--font_weight_bold);
              line-height: ${mobile ? 1.35 : 1.3};
              color: var(--color_06);
            `,
            !mobile &&
              css`
                flex: 1;
                min-width: 0;
              `,
          ]}
        >
          {title}
          {isNewNotice(createdDate) && (
            <>
              {/* 여백 대신 빈칸을 둔다. NEW 만 다음 줄로 넘어가도 제목의 왼쪽 선에 맞는다 */}
              {'  '}
              <span
                css={css`
                  display: inline-flex;
                  vertical-align: ${mobile ? 1 : 2}px;
                `}
              >
                <NewChip />
              </span>
            </>
          )}
        </span>
      );
      return (
        <li key={noticeId} data-notice-row={noticeId}>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setOpenId(expanded ? undefined : noticeId)}
            css={[
              css`
                box-sizing: border-box;
                display: flex;
                align-items: center;
                gap: ${mobile ? 10 : 12}px;
                width: 100%;
                min-height: ${mobile ? 64 : 60}px;
                padding: ${mobile ? '12px 20px' : '12px 28px'};
                border: 0;
                border-bottom: 1px solid var(--color_02);
                background: none;
                font-family: inherit;
                text-align: left;
                cursor: pointer;
                &:hover {
                  background: var(--background_color_01);
                }
                &:focus-visible {
                  outline: 2px solid var(--color_06);
                  outline-offset: -2px;
                }
              `,
              // 펼치면 내용까지 한 묶음이다
              pinned && pinnedCss(lastPinned && !expanded),
            ]}
          >
            {mobile ? (
              <span
                css={css`
                  flex: 1;
                  min-width: 0;
                  display: flex;
                  flex-direction: column;
                  gap: 6px;
                `}
              >
                {name}
                {date}
              </span>
            ) : (
              <>
                {name}
                {date}
              </>
            )}
            <ChevronDown
              size={16}
              strokeWidth={2}
              color="#666666"
              aria-hidden="true"
              css={css`
                flex: none;
                transition: transform 0.2s ease;
                transform: rotate(${expanded ? 180 : 0}deg);
              `}
            />
          </button>
          {expanded && (
            <div
              css={[
                textCss,
                css`
                  padding: ${mobile ? '14px 20px 18px' : '20px 28px 22px'};
                  border-bottom: 1px solid var(--color_02);
                  background: var(--background_color_01);
                  font-size: var(--font_size_14);
                  line-height: 1.6;
                  color: var(--color_06);
                `,
                pinned && pinnedCss(lastPinned),
              ]}
            >
              <RichText value={content} />
            </div>
          )}
        </li>
      );
    },
  );

  return (
    <>
      <NoticeStatus notices={notices} />
      <ul>{rows.slice(0, shown)}</ul>
      {hasMore && (
        <button
          type="button"
          onClick={() => {
            keepFocus();
            showMore();
          }}
          css={[
            buttonCss,
            css`
              display: flex;
              width: ${mobile ? 'calc(100% - 40px)' : '200px'};
              margin: 16px auto;
            `,
          ]}
        >
          더보기
        </button>
      )}
    </>
  );
};

export default NoticeList;
