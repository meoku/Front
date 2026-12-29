// 코너 적기의 스티커 창. PC와 같은 내용이 아래에서 올라온다
import { css } from '@emotion/react';
import { useLayoutEffect, useRef } from 'react';
import { useVisualViewport } from '../../../hooks/useVisualViewport';
import CommunityDialog from '../../community/CommunityDialog';
import { StickerForm } from '../StickerPopover';

interface StickerSheetProps {
  menuDate: string;
  cornerName: string;
  value: string | null;
  onApply: (value: string | null) => void;
  onClose: () => void;
}

const StickerSheet = ({ menuDate, cornerName, value, onApply, onClose }: StickerSheetProps) => {
  const { height, covered } = useVisualViewport();
  const formRef = useRef<HTMLDivElement>(null);

  // 키보드가 올라와 창이 낮아지면 적는 칸과 [적용]이 있는 아래쪽을 보인다
  useLayoutEffect(() => {
    const dialog = formRef.current?.closest('dialog');
    if (dialog && document.activeElement instanceof HTMLInputElement)
      dialog.scrollTop = dialog.scrollHeight;
  }, [height]);

  return (
    <CommunityDialog
      onClose={onClose}
      // 키보드 바로 위에 놓는다. 가려지면 브라우저가 화면을 밀어 올린다
      css={css`
        max-height: ${height * 0.92}px;
        margin-bottom: ${covered}px;
        overscroll-behavior: contain;
      `}
      title={
        <>
          스티커{' '}
          <span
            css={css`
              margin-left: 4px;
              font-size: var(--font_size_14);
              font-weight: 400;
              color: var(--color_05);
            `}
          >
            {cornerName}
          </span>
        </>
      }
    >
      <div ref={formRef}>
        <StickerForm menuDate={menuDate} value={value} onApply={onApply} />
      </div>
      <button
        type="button"
        onClick={onClose}
        css={css`
          display: block;
          box-sizing: border-box;
          width: 100%;
          height: 48px;
          margin-top: 24px;
          border: 1px solid var(--color_03);
          border-radius: 10px;
          background: var(--background_color_02);
          font-family: inherit;
          font-size: var(--font_size_14);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
          cursor: pointer;
        `}
      >
        닫기
      </button>
    </CommunityDialog>
  );
};

export default StickerSheet;
