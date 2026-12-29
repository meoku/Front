// 코너 상자의 사진 칸(96×72, small 이면 64×48). 누르면 사진 고르기 창(SCR-MENU-0011)
import { css, keyframes } from '@emotion/react';
import { CircleAlert, ImagePlus } from 'lucide-react';
import { useState } from 'react';
import type { MenuInput } from '../../../hooks/useMenuInput';
import { ERROR } from '../adminStyles';
import PhotoSheet from './PhotoSheet';

const overlayCss = css`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(255, 255, 255, 0.7);
  font-family: inherit;
  font-weight: var(--font_weight_bold);
`;

const hop = keyframes`
  30% { transform: translateY(-4px); }
  60%, 100% { transform: none; }
`;

/** 공통 로딩의 점은 10px 씩 튀어 이 칸의 글자와 겹친다 */
const dotsCss = css`
  display: flex;
  gap: 4px;
  & > i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--color_01);
    animation: ${hop} 0.9s ease-in-out infinite;
  }
  & > i:nth-of-type(2) {
    animation-delay: 0.12s;
  }
  & > i:nth-of-type(3) {
    animation-delay: 0.24s;
  }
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
    failed: '사진 올리기 실패',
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
          border: ${{
            none: '1px dashed var(--color_03)',
            failed: `2px solid ${ERROR}`,
            sending: 0,
            ready: 0,
          }[state]};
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
              ${state === 'failed' && 'filter: grayscale(1);'}
            `}
          />
        )}
        {state === 'none' && <ImagePlus size={28} aria-hidden />}
        {state === 'sending' && (
          <span
            css={[
              overlayCss,
              css`
                font-size: ${small ? 11 : 13}px;
                color: var(--color_06);
              `,
            ]}
          >
            <span css={dotsCss}>
              <i />
              <i />
              <i />
            </span>
            올리는 중
          </span>
        )}
        {state === 'failed' && (
          <span
            css={[
              overlayCss,
              css`
                font-size: ${small ? 11 : 13}px;
                color: ${ERROR};
              `,
            ]}
          >
            <CircleAlert size={small ? 16 : 20} aria-hidden />못 올렸어요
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
