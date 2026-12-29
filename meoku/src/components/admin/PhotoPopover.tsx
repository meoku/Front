// 메뉴 등록 (PC)의 코너 사진: 코너 아랫줄의 사진 버튼과 작은 창
import { css } from '@emotion/react';
import { Image, ImagePlus } from 'lucide-react';
import { useState } from 'react';
import type { UsedPhoto } from '../../api/photoApi';
import { dateText } from '../../utils/dateUtils';
import CornerPopover from './CornerPopover';

const focusCss = css`
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 2px;
  }
`;

const imageCss = css`
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: var(--color_02);
  object-fit: cover;
`;

/** 못 불러오면 깨진 그림 대신 빈 그림을 보인다 */
const Photo = ({ src, alt, className }: { src: string; alt: string; className?: string }) => {
  const [broken, setBroken] = useState<string | null>(null);
  return broken === src ? (
    <span
      role="img"
      aria-label="불러오지 못한 사진"
      className={className}
      css={css`
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--color_02);
        color: var(--color_04);
      `}
    >
      <Image size={14} aria-hidden="true" />
    </span>
  ) : (
    // 끌 수 있으면 화면의 사진이 파일처럼 다른 코너에 놓인다
    <img
      src={src}
      alt={alt}
      draggable={false}
      onError={() => setBroken(src)}
      className={className}
      css={css`
        display: block;
      `}
    />
  );
};

interface PhotoButtonProps {
  label: string;
  has: boolean;
  /** 올리는 중에 사진을 줄이는 동안은 없다 */
  url: string | null;
  expanded: boolean;
  onClick: () => void;
}

export const PhotoButton = ({ label, has, url, expanded, onClick }: PhotoButtonProps) => (
  <button
    type="button"
    aria-label={label}
    aria-expanded={expanded}
    data-photo-chip
    onClick={onClick}
    css={[
      focusCss,
      css`
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 26px;
        height: 26px;
        overflow: hidden;
        padding: 0;
        border: var(--border_default);
        border-radius: 6px;
        background: var(--background_color_02);
        color: var(--color_05);
        cursor: pointer;
      `,
    ]}
  >
    {!has && <ImagePlus size={14} aria-hidden="true" />}
    {url && (
      <Photo
        src={url}
        alt=""
        css={css`
          width: 100%;
          height: 100%;
          object-fit: cover;
        `}
      />
    )}
  </button>
);

const buttonCss = [
  focusCss,
  css`
    box-sizing: border-box;
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--color_03);
    border-radius: 8px;
    background: var(--background_color_02);
    font-family: inherit;
    font-size: 13px;
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
    cursor: pointer;
  `,
];

const noteCss = css`
  margin-top: 16px;
  font-size: 12px;
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
`;

/** 'YYYY-MM-DD' → 9월 25일 (금) */
interface PhotoPopoverProps {
  title: string;
  /** 지금 사진. null 이면 고르는 모습 */
  current: { url: string | null } | null;
  /** 전에 올린 사진. 사이드 코너에만 넘긴다 */
  used: UsedPhoto[];
  usedFailed: boolean;
  onClose: () => void;
  onPickFile: () => void;
  onChange: () => void;
  onRemove: () => void;
  onUse: (url: string) => void;
}

const PhotoPopover = ({
  title,
  current,
  used,
  usedFailed,
  onClose,
  onPickFile,
  onChange,
  onRemove,
  onUse,
}: PhotoPopoverProps) => (
  <CornerPopover
    heading="사진"
    label={`${title} 사진`}
    title={title}
    chip="[data-photo-chip]"
    onClose={onClose}
  >
    {current ? (
      <>
        {current.url && (
          <Photo
            src={current.url}
            alt={`${title} 사진`}
            css={[
              imageCss,
              css`
                margin-top: 12px;
                border-radius: 10px;
              `,
            ]}
          />
        )}
        <div
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: 14px;
          `}
        >
          <button type="button" onClick={onRemove} css={buttonCss}>
            사진 빼기
          </button>
          <button type="button" data-autofocus onClick={onChange} css={buttonCss}>
            바꾸기
          </button>
        </div>
      </>
    ) : (
      <>
        <button
          type="button"
          data-autofocus
          onClick={onPickFile}
          css={[
            buttonCss,
            css`
              width: 100%;
              margin-top: 12px;
            `,
          ]}
        >
          파일에서 고르기
        </button>
        {usedFailed ? (
          <p css={noteCss}>전에 올린 사진을 불러오지 못했어요.</p>
        ) : (
          used.length > 0 && (
            <>
              <p css={noteCss}>전에 올린 사진</p>
              <ul
                css={css`
                  display: grid;
                  grid-template-columns: 1fr 1fr;
                  gap: 12px 8px;
                  max-height: 360px;
                  overflow-y: auto;
                  margin: 4px -4px 0;
                  padding: 4px;
                  list-style: none;
                `}
              >
                {used.map(({ url, menuDate, menus }) => (
                  <li key={url}>
                    <button
                      type="button"
                      onClick={() => onUse(url)}
                      css={[
                        focusCss,
                        css`
                          display: block;
                          width: 100%;
                          padding: 0;
                          border: 0;
                          background: none;
                          font-family: inherit;
                          text-align: left;
                          cursor: pointer;
                        `,
                      ]}
                    >
                      <Photo src={url} alt="" css={imageCss} />
                      <b
                        css={css`
                          display: block;
                          margin-top: 6px;
                          font-weight: var(--font_weight_bold);
                          font-size: 12px;
                          color: var(--color_06);
                        `}
                      >
                        {dateText(menuDate)}
                      </b>
                      <span
                        css={css`
                          display: -webkit-box;
                          -webkit-box-orient: vertical;
                          -webkit-line-clamp: 2;
                          overflow: hidden;
                          margin-top: 4px;
                          font-size: 12px;
                          line-height: 1.3;
                          color: var(--color_05);
                          word-break: keep-all;
                          overflow-wrap: anywhere;
                        `}
                      >
                        {menus.join(', ')}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )
        )}
      </>
    )}
  </CornerPopover>
);

export default PhotoPopover;
