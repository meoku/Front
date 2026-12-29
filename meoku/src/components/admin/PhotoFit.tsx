// SCR-MENU-0017 사진 맞추기. 이용자에게 보일 자리를 4:3 틀에 맞춘다 (REQ-0020)
import { css } from '@emotion/react';
import { RotateCw } from 'lucide-react';
import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { shrinkPhoto, UNREADABLE_PHOTO } from '../../utils/photo';
import {
  centerFrame,
  frameOf,
  frameText,
  moveFrame,
  PhotoFrame,
  withoutFrame,
  zoomFrame,
} from '../../utils/photoFrame';
import LoadingDots from '../common/LoadingDots';
import MenuPhoto from '../common/MenuPhoto';
import CommunityDialog, { dialogButtonsCss } from '../community/CommunityDialog';
import { buttonCss, primaryButtonCss } from '../community/communityStyles';

const KEY_STEP = 0.05;
const KEY_ZOOM = 1.1;
const CENTER = { x: 0.5, y: 0.5 };

/** 창 폭을 꽉 채운다. 틀 밖으로 나간 사진이 여기까지 흐리게 보인다 */
const stageCss = css`
  margin: 16px -${isMobile ? 20 : 28}px 0;
  padding: min(71px, 8vh) ${isMobile ? 20 : 28}px;
  overflow: hidden;
  background: var(--color_02);
`;

const frameCss = css`
  position: relative;
  display: flex;
  /* 화면이 낮으면(가로로 든 휴대폰) 아래 버튼까지 보이게 줄인다. 160px 은 제목과 버튼 줄 */
  width: min(100%, max(160px, (76vh - 160px) * 4 / 3));
  aspect-ratio: 4 / 3;
  margin: 0 auto;
  border-radius: 10px;
  background: var(--color_02);
  cursor: grab;
  /* 흐리게 보이는 곳을 잡아도 움직인다 */
  &::before {
    content: '';
    position: absolute;
    inset: -71px -28px;
  }
  /* 틀 밖을 옅게 덮는다. 흰 사진에서도 틀이 보이게 가는 선을 둔다 */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 1px solid var(--color_04);
    border-radius: 10px;
    box-shadow: 0 0 0 100vmax rgba(255, 255, 255, 0.68);
    pointer-events: none;
  }
  /* 화면이 밀리거나 커지지 않고 사진만 움직인다 */
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  &:active {
    cursor: grabbing;
  }
  /* 틀 밖으로 나온 사진에 가리지 않게 맨 위에 그린다 */
  &:focus-visible {
    outline: none;
    &::after {
      outline: 2px solid var(--color_06);
      outline-offset: 2px;
    }
  }
`;

const photoCss = css`
  width: 100%;
  height: 100%;
  overflow: visible;
  background: none;
  font-size: var(--font_size_14);
  pointer-events: none;
`;

/** 못 여는 사진: 틀은 그대로 두어 창 크기가 바뀌지 않는다 */
const unreadableCss = css`
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 0 24px;
  font-size: var(--font_size_14);
  line-height: 20px;
  text-align: center;
  word-break: keep-all;
  color: var(--color_05);
  &,
  &:active {
    cursor: default;
  }
  & > p {
    position: relative;
  }
`;

const turnCss = css`
  ${isMobile ? '&& { flex: none; height: 48px; }' : 'margin-right: auto;'}
`;

/** 손가락들의 가운데와 벌어진 거리 */
const gripOf = (points: { x: number; y: number }[]) => {
  const [a, b = a] = points;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
};

interface PhotoFitProps {
  /** 고른 파일, 또는 전에 올린 사진의 주소 */
  photo: Blob | string;
  cornerName: string;
  onClose: () => void;
  /** photo 는 줄인 파일(받은 것이 주소면 맞춘 자리를 뗀 주소), frame 은 주소 끝에 붙일 자리 */
  onDone: (photo: Blob | string, frame: string) => void;
}

const PhotoFit = ({ photo, cornerName, onClose, onDone }: PhotoFitProps) => {
  const [ready, setReady] = useState<{ photo: Blob | string; url: string; turns: number }>();
  const [unreadable, setUnreadable] = useState(false);
  /** 오른쪽으로 90도씩 돌린 횟수 */
  const [turns, setTurns] = useState(0);
  /** 사진의 폭 ÷ 높이. 사진이 열려야 안다 */
  const [ratio, setRatio] = useState<number>();
  const [frame, setFrame] = useState<PhotoFrame>();
  /** 줄여 둔 것. 돌릴 때마다 큰 원본을 다시 열지 않는다 */
  const shrunk = useRef<Promise<Blob | null>>();
  const box = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<number, { x: number; y: number }>()).current;

  useEffect(() => {
    if (typeof photo === 'string') {
      const url = withoutFrame(photo);
      setReady({ photo: url, url, turns });
      return;
    }
    let closed = false;
    let url: string | undefined;
    const turned = async () => {
      shrunk.current ??= shrinkPhoto(photo);
      const small = await shrunk.current;
      return small && turns && !closed ? shrinkPhoto(small, turns) : small;
    };
    turned().then((small) => {
      if (closed) return;
      if (!small) {
        setUnreadable(true);
        return;
      }
      url = URL.createObjectURL(small);
      setReady({ photo: small, url, turns });
      setFrame(undefined);
    });
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [photo, turns]);

  const change = (next: (frame: PhotoFrame, ratio: number) => PhotoFrame) => {
    if (ratio) setFrame((now) => now && next(now, ratio));
  };

  // 리액트의 wheel·touch 는 창보다 늦게 오거나 막을 수 없다. 틀을 끌 때 창이 함께 내려가지 않게 여기서 멈춘다
  const latestChange = useRef(change);
  latestChange.current = change;
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const stop = (e: Event) => e.stopPropagation();
    const hold = (e: Event) => e.preventDefault();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const { left, top, width, height } = node.getBoundingClientRect();
      const at = { x: (e.clientX - left) / width, y: (e.clientY - top) / height };
      // 줄 단위로 주는 브라우저가 있다
      const delta = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
      latestChange.current((now, r) => zoomFrame(now, r, Math.exp(-delta * 0.002), at));
    };
    node.addEventListener('touchstart', stop, { passive: true });
    node.addEventListener('touchmove', hold, { passive: false });
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      node.removeEventListener('touchstart', stop);
      node.removeEventListener('touchmove', hold);
      node.removeEventListener('wheel', onWheel);
    };
  }, []);

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onMove = (e: PointerEvent) => {
    if (!points.has(e.pointerId)) return;
    const before = gripOf([...points.values()]);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const after = gripOf([...points.values()]);
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    change((now, r) => {
      const moved = moveFrame(now, r, (after.x - before.x) / width, (after.y - before.y) / height);
      if (!before.apart || !after.apart) return moved;
      const at = { x: (after.x - left) / width, y: (after.y - top) / height };
      return zoomFrame(moved, r, after.apart / before.apart, at);
    });
  };
  const onUp = (e: PointerEvent) => points.delete(e.pointerId);

  const onKey = (e: KeyboardEvent) => {
    // 화면 크기 바꾸기, 뒤로 가기 같은 브라우저 단축키
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const move = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }[e.key];
    const scale = { '+': KEY_ZOOM, '=': KEY_ZOOM, '-': 1 / KEY_ZOOM }[e.key];
    if (!move && !scale) return;
    e.preventDefault();
    change((now, r) =>
      move ? moveFrame(now, r, move[0], move[1]) : zoomFrame(now, r, scale ?? 1, CENTER),
    );
  };

  return (
    <CommunityDialog
      onClose={onClose}
      title={
        <>
          사진 맞추기{' '}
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
      <div css={stageCss}>
        {unreadable ? (
          <div css={[frameCss, unreadableCss]}>
            <p role="alert">{UNREADABLE_PHOTO}</p>
          </div>
        ) : (
          <div
            ref={box}
            role="group"
            tabIndex={0}
            aria-label="이용자에게 보일 자리. 화살표로 옮기고 더하기와 빼기로 크기를 바꿔요"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKey}
            css={frameCss}
          >
            {ready ? (
              <MenuPhoto
                labeled
                src={`${ready.url}${frame ? frameText(frame) : ''}`}
                alt=""
                onLoad={({ naturalWidth, naturalHeight }) => {
                  const loaded = naturalWidth / naturalHeight;
                  setRatio(loaded);
                  setFrame(
                    (typeof photo === 'string' ? frameOf(photo) : null) ?? centerFrame(loaded),
                  );
                }}
                css={photoCss}
              />
            ) : (
              <span
                css={[
                  photoCss,
                  css`
                    display: flex;
                    align-items: center;
                    justify-content: center;
                  `,
                ]}
              >
                <LoadingDots />
              </span>
            )}
          </div>
        )}
      </div>
      {/* 못 여는 사진이어도 줄은 그대로 두어 창 크기가 바뀌지 않는다 */}
      <div data-bottom-bar css={dialogButtonsCss}>
        {/* 전에 올린 사진은 저장소가 파일을 읽지 못하게 해 돌릴 수 없다 */}
        {typeof photo !== 'string' && (
          <button
            type="button"
            disabled={unreadable}
            onClick={() => setTurns((now) => (now + 1) % 4)}
            css={[buttonCss, turnCss]}
          >
            <RotateCw size={18} aria-hidden="true" />
            회전
          </button>
        )}
        {/* 휴대폰은 오른쪽 위의 X로 닫는다 */}
        {!isMobile && (
          <button type="button" onClick={onClose} css={buttonCss}>
            취소
          </button>
        )}
        <button
          type="button"
          // 돌리는 동안에는 앞의 사진이 보이므로 넣지 못하게 한다
          disabled={unreadable || ready?.turns !== turns || !frame}
          onClick={() => ready && frame && onDone(ready.photo, frameText(frame))}
          css={[buttonCss, primaryButtonCss, isMobile && { height: 48 }]}
        >
          넣기
        </button>
      </div>
    </CommunityDialog>
  );
};

export default PhotoFit;
