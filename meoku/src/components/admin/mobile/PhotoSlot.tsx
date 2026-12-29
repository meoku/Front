// 코너 상자의 사진 칸(96×72, small 이면 64×48). 누르면 사진 고르기 창(SCR-MENU-0011)
import { css } from '@emotion/react';
import { CircleAlert, ImagePlus } from 'lucide-react';
import { useState } from 'react';
import type { MenuInput } from '../../../hooks/useMenuInput';
import LoadingDots from '../../common/LoadingDots';
import MenuPhoto from '../../common/MenuPhoto';
import { ERROR } from '../adminStyles';
import PhotoSheet from './PhotoSheet';

export interface PhotoSlotProps {
  input: MenuInput;
  menuDate: string;
  cornerIndex: number;
  small?: boolean;
}

const PhotoSlot = ({ input, menuDate, cornerIndex, small = false }: PhotoSlotProps) => {
  const [open, setOpen] = useState(false);
  const corner = input.week.days.find((day) => day.menuDate === menuDate)?.corners[cornerIndex];
  if (!corner) return null;
  const { state, url } = input.photos.stateOf(corner);
  const action = {
    none: '사진 넣기',
    ready: '사진 바꾸기',
    sending: '사진 올리는 중',
    failed: '사진 업로드 실패',
  }[state];

  return (
    <>
      <button
        type="button"
        data-photo-slot
        aria-haspopup="dialog"
        aria-label={`${corner.cornerName || '코너'} ${action}`}
        onClick={() => setOpen(true)}
        css={css`
          flex: none;
          display: flex;
          flex-direction: column;
          gap: 4px;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          width: ${small ? 64 : 96}px;
          height: ${small ? 48 : 72}px;
          padding: 0;
          overflow: hidden;
          border: ${{
            none: '1px dashed var(--color_03)',
            failed: `2px solid ${ERROR}`,
            sending: '1px solid var(--color_03)',
            ready: 0,
          }[state]};
          border-radius: 10px;
          background: ${state === 'ready' ? 'var(--color_02)' : 'var(--background_color_01)'};
          font-family: inherit;
          font-size: ${small ? 11 : 13}px;
          font-weight: var(--font_weight_bold);
          white-space: nowrap;
          color: ${state === 'failed' ? ERROR : 'var(--color_05)'};
          cursor: pointer;
        `}
      >
        {url && (
          <MenuPhoto
            src={url}
            alt=""
            css={css`
              width: 100%;
              height: 100%;
            `}
          />
        )}
        {state === 'none' && <ImagePlus size={28} aria-hidden />}
        {state === 'sending' && (
          <>
            <LoadingDots />
            올리는 중
          </>
        )}
        {state === 'failed' && (
          <>
            <CircleAlert size={small ? 16 : 20} aria-hidden />
            업로드 실패
          </>
        )}
      </button>
      {open && (
        <PhotoSheet
          input={input}
          menuDate={menuDate}
          cornerIndex={cornerIndex}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};

export default PhotoSlot;
