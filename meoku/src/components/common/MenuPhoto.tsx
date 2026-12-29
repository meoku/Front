// 코너 사진 한 장. 올린 사람이 맞춘 자리만 보이고, 오기 전까지는 움직이는 점이 보인다 (BR-PHOTO-0008, REQ-0022)
import { css, keyframes } from '@emotion/react';
import { Image } from 'lucide-react';
import { useState } from 'react';
import { frameOf, withoutFrame } from '../../utils/photoFrame';
import LoadingDots from './LoadingDots';

const appear = keyframes`
  from { visibility: hidden; }
`;

const boxCss = css`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  overflow: hidden;
  background: var(--color_02);
  color: var(--color_05);
`;

/** 바로 오는 사진은 점이 깜빡이지 않는다 */
const waitingCss = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  animation: ${appear} 0.2s step-end;
`;

const imageCss = css`
  position: absolute;
  top: 0;
  left: 0;
  max-width: none;
`;

interface MenuPhotoProps {
  /** 맞춘 자리가 붙어 있으면 그 자리만, 없으면 가운데를 꽉 채운다 */
  src: string;
  alt: string;
  /** 맞춘 자리를 쓰지 않고 사진 전체를 자르지 않고 보인다 */
  whole?: boolean;
  /** 불러오는 중과 실패를 글로도 알린다. 작은 자리는 점과 그림만 */
  labeled?: boolean;
  dotSize?: number;
  onLoad?: (image: HTMLImageElement) => void;
  onFail?: () => void;
  className?: string;
}

const MenuPhoto = ({
  src,
  alt,
  whole = false,
  labeled = false,
  dotSize = 7,
  onLoad,
  onFail,
  className,
}: MenuPhotoProps) => {
  // 자리만 바뀌면 다시 받지 않는다
  const file = withoutFrame(src);
  const [result, setResult] = useState<{ file: string; ok: boolean }>();
  const state = result?.file !== file ? 'loading' : result.ok ? 'ready' : 'failed';
  const frame = whole ? null : frameOf(src);

  return (
    <span className={className} css={boxCss}>
      {state === 'loading' && (
        <span css={waitingCss}>
          <LoadingDots size={dotSize} />
          {labeled && '사진 불러오는 중'}
        </span>
      )}
      {state === 'failed' ? (
        labeled ? (
          '사진을 불러오지 못했어요'
        ) : (
          <span role="img" aria-label="불러오지 못한 사진" css={{ display: 'flex' }}>
            <Image size={14} aria-hidden="true" />
          </span>
        )
      ) : (
        // 끌 수 있으면 화면의 사진이 파일처럼 다른 코너에 놓인다
        <img
          src={file}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            setResult({ file, ok: true });
            onLoad?.(e.currentTarget);
          }}
          onError={() => {
            setResult({ file, ok: false });
            onFail?.();
          }}
          css={imageCss}
          style={{
            opacity: state === 'ready' ? 1 : 0,
            ...(frame
              ? {
                  width: `${100 / frame.w}%`,
                  transform: `translate(${-frame.x * 100}%, ${-frame.y * 100}%)`,
                }
              : { width: '100%', height: '100%', objectFit: whole ? 'contain' : 'cover' }),
          }}
        />
      )}
    </span>
  );
};

export default MenuPhoto;
