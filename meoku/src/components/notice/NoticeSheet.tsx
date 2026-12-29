// 공지사항 (SCR-NOTICE-0001): PC 는 가운데 창(2-3), 모바일은 아래에서 올라오는 창(M2-3)
import { css, Global } from '@emotion/react';
import { useLayoutEffect, useRef } from 'react';
import icClose from '/icClose.svg';
import { NoticesState } from '../../hooks/useNotices';
import { usePopupBack } from '../../hooks/usePopupBack';
import CommunityDialog, { centerTitleCss } from '../community/CommunityDialog';
import NoticeList from './NoticeList';

/** 고른 글을 펼친 채로 보인다 */
const openIdOf = ({ view }: NoticesState) => (view?.kind === 'list' ? view.openId : undefined);

const MobileSheet = ({ notices }: { notices: NoticesState }) => (
  <CommunityDialog
    title="공지사항"
    onClose={() => notices.close()}
    closeButton
    css={[
      centerTitleCss,
      css`
        max-height: 86%;
        line-height: 1;
        box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.18);
      `,
    ]}
  >
    <div
      css={css`
        margin: 0 -20px;
        border-top: var(--border_default);
      `}
    >
      <NoticeList notices={notices} initialOpen={openIdOf(notices)} mobile />
    </div>
  </CommunityDialog>
);

const PcDialog = ({ notices }: { notices: NoticesState }) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => notices.close();
  usePopupBack(close);

  // 브라우저 dialog 로 열어 Tab 이 창 뒤로 나가지 않는다
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    // showModal 이 없는 옛 브라우저는 그냥 연다
    if (dialog?.showModal) dialog.showModal();
    else dialog?.setAttribute('open', '');
    closeRef.current?.focus();
    return () => dialog?.close?.();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label="공지사항"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // 어두운 곳을 누르면 닫는다. 창 안쪽은 아래 div 가 덮고 있다
      onClick={(e) => e.target === e.currentTarget && close()}
      css={css`
        box-sizing: border-box;
        max-width: none;
        max-height: none;
        padding: 0;
        border: 0;
        background: none;
        overflow: visible;
        &::backdrop {
          background: rgba(0, 0, 0, 0.7);
        }
      `}
    >
      {/* 뒤 화면은 움직이지 않는다. 빈 스크롤바 자리는 창의 어두운 바탕이 덮지 못해 같은 색으로 칠한다 */}
      <Global
        styles={{
          ':root': { overflowY: 'hidden', background: '#4a4a4a' },
          // 본문보다 좁은 PC 창에서 옆으로 밀어 본 곳까지 body 바탕을 잇는다
          ':root body': { minWidth: 'fit-content' },
        }}
      />
      <div
        css={css`
          position: relative;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          width: 560px;
          max-height: calc(100vh - 80px);
          padding: 42px 0 12px;
          border: var(--border_default);
          border-radius: var(--radius_widget);
          background: var(--background_color_02);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        `}
      >
        <h2
          css={css`
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            text-align: center;
            color: var(--color_05);
          `}
        >
          공지사항
        </h2>
        <div
          css={css`
            margin-top: 24px;
            border-top: var(--border_default);
            /* 글이 많으면 목록만 스크롤된다 */
            min-height: 0;
            overflow-y: auto;
          `}
        >
          <NoticeList notices={notices} initialOpen={openIdOf(notices)} />
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label="닫기"
          onClick={close}
          css={css`
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 2;
            padding: 0;
            border: 0;
            background: none;
            cursor: pointer;
            img {
              display: block;
              width: 36px;
              height: 36px;
            }
          `}
        >
          <img src={icClose} alt="" />
        </button>
      </div>
    </dialog>
  );
};

const NoticeSheet = ({ notices, mobile = false }: { notices: NoticesState; mobile?: boolean }) =>
  mobile ? <MobileSheet notices={notices} /> : <PcDialog notices={notices} />;

export default NoticeSheet;
