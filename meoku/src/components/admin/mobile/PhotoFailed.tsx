// 사진을 올리지 못한 코너의 안내: 까닭, [다시 올리기](다시 보내도 막힐 것이면 [다른 사진 고르기]), [빼기]. 못 올린 사진이 없으면 아무것도 없다
import { css } from '@emotion/react';
import { MouseEvent, useState } from 'react';
import type { MenuInput } from '../../../hooks/useMenuInput';
import { ERROR } from '../adminStyles';
import PhotoSheet from './PhotoSheet';

const boxCss = css`
  word-break: keep-all;
  & > span > b {
    display: block;
    font-size: 15px;
    font-weight: var(--font_weight_bold);
    line-height: 22px;
    color: ${ERROR};
  }
  & > span > p {
    font-size: var(--font_size_14);
    line-height: 20px;
    color: var(--color_06);
  }
  & > div {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  & > div > button {
    box-sizing: border-box;
    height: 48px;
    padding: 0 16px;
    border: 1px solid var(--color_03);
    border-radius: 10px;
    background: var(--background_color_02);
    font-family: inherit;
    font-size: var(--font_size_14);
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
    cursor: pointer;
  }
  & > div > button:first-of-type {
    flex: 1;
    border-color: var(--color_06);
    background: var(--color_06);
    color: var(--background_color_02);
  }
`;

interface PhotoFailedProps {
  input: MenuInput;
  menuDate: string;
  cornerIndex: number;
  className?: string;
}

const PhotoFailed = ({ input, menuDate, cornerIndex, className }: PhotoFailedProps) => {
  const [picking, setPicking] = useState(false);
  const corner = input.week.days.find((day) => day.menuDate === menuDate)?.corners[cornerIndex];
  const photo = corner && input.photos.stateOf(corner);
  if (photo?.state !== 'failed') return null;
  const place = { menuDate, cornerIndex };
  // 누르면 이 안내가 사라지므로 초점을 사진 칸으로 옮긴다
  const leave = (work: () => void) => (e: MouseEvent) => {
    e.currentTarget
      .closest('section, dialog')
      ?.querySelector<HTMLElement>('[data-photo-slot]')
      ?.focus();
    work();
  };
  return (
    <div data-photo-failed={corner?.detail?.menuDetailsImgUrl} className={className} css={boxCss}>
      <span role="alert">
        <b>사진을 올리지 못했어요</b>
        <p>{photo.message}</p>
      </span>
      <div>
        {photo.refused ? (
          <button type="button" aria-haspopup="dialog" onClick={() => setPicking(true)}>
            다른 사진 고르기
          </button>
        ) : (
          <button type="button" onClick={leave(() => input.photos.retry(place))}>
            다시 올리기
          </button>
        )}
        <button type="button" onClick={leave(() => input.photos.remove(place))}>
          빼기
        </button>
      </div>
      {picking && <PhotoSheet input={input} {...place} onClose={() => setPicking(false)} />}
    </div>
  );
};

export default PhotoFailed;
