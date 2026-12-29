// 코너 상자의 사진 칸(96×72, small 이면 64×48). 누르면 사진 고르기 창(SCR-MENU-0011)
import { css } from '@emotion/react';
import { ImagePlus, RotateCw } from 'lucide-react';
import { useState } from 'react';
import type { MenuInput } from '../../../hooks/useMenuInput';
import { ERROR } from '../adminStyles';
import PhotoSheet from './PhotoSheet';

const overlayCss = css`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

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
    failed: '사진 다시 올리기',
  }[state];

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${corner.cornerName || '코너'} ${action}`}
        onClick={() => setOpen(true)}
        css={css`
          position: relative;
          flex: none;
          display: flex;
          align-items: center;
          justify-content: center;
          box-sizing: border-box;
          width: ${small ? 64 : 96}px;
          height: ${small ? 48 : 72}px;
          padding: 0;
          overflow: hidden;
          border: ${state === 'none' ? '1px dashed var(--color_03)' : 'none'};
          border-radius: 10px;
          background: ${state === 'none' ? 'var(--background_color_01)' : 'var(--color_02)'};
          color: var(--color_05);
          cursor: pointer;
        `}
      >
        {url && (
          <img
            src={url}
            alt=""
            css={css`
              display: block;
              width: 100%;
              height: 100%;
              object-fit: cover;
            `}
          />
        )}
        {state === 'none' && <ImagePlus size={28} aria-hidden />}
        {state === 'sending' && (
          <span
            css={[
              overlayCss,
              css`
                gap: 4px;
                background: rgba(255, 255, 255, 0.7);
                & > i {
                  width: 7px;
                  height: 7px;
                  border-radius: 50%;
                  background: var(--color_01);
                }
              `,
            ]}
          >
            <i />
            <i />
            <i />
          </span>
        )}
        {state === 'failed' && (
          <span
            css={[
              overlayCss,
              css`
                flex-direction: column;
                gap: 4px;
                background: rgba(255, 255, 255, 0.82);
                font-family: inherit;
                font-size: ${small ? 11 : 13}px;
                font-weight: 700;
                color: ${ERROR};
              `,
            ]}
          >
            <RotateCw size={small ? 16 : 20} aria-hidden />
            다시 올리기
          </span>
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
