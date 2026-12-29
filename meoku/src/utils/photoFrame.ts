// 4:3 틀에 맞춘 사진 자리. 사진은 자르지 않고 주소 끝에 '#왼쪽,위,폭'(사진 크기의 만분율)으로 붙인다 (BR-PHOTO-0008)
export interface PhotoFrame {
  /** 틀의 왼쪽과 위. 사진이 틀보다 작으면 음수다 */
  x: number;
  y: number;
  /** 틀의 폭. 1 이면 사진 폭 전체, 1 보다 크면 옆이 남는다 */
  w: number;
}

const FRAME_RATIO = 4 / 3;
/** 틀에 꽉 찬 크기에서 이만큼까지 키우고 줄인다. 아주 긴 사진도 서버가 받는 다섯 자리를 넘지 않는다 */
const MAX_ZOOM = 4;

/** 틀의 높이(사진 높이 가운데 얼마). ratio 는 사진의 폭 ÷ 높이 */
const heightOf = (w: number, ratio: number) => (w * ratio) / FRAME_RATIO;

/** 틀이 사진 안에 있게 한다. 틀이 더 크면 사진을 가운데 둔다 */
const keepIn = (start: number, size: number) =>
  size >= 1 ? (1 - size) / 2 : Math.min(Math.max(start, 0), 1 - size);

const fit = ({ x, y, w }: PhotoFrame, ratio: number): PhotoFrame => ({
  x: keepIn(x, w),
  y: keepIn(y, heightOf(w, ratio)),
  w,
});

/** 처음 자리: 사진 가운데가 틀에 꽉 찬다 */
export const centerFrame = (ratio: number): PhotoFrame => {
  const w = Math.min(1, FRAME_RATIO / ratio);
  return fit({ x: (1 - w) / 2, y: (1 - heightOf(w, ratio)) / 2, w }, ratio);
};

/** 사진을 끈다. dx, dy 는 틀의 폭과 높이 가운데 얼마를 움직였는지 */
export const moveFrame = (frame: PhotoFrame, ratio: number, dx: number, dy: number) =>
  fit({ ...frame, x: frame.x - dx * frame.w, y: frame.y - dy * heightOf(frame.w, ratio) }, ratio);

/** 틀 안의 한 점(0~1)을 그 자리에 둔 채 사진을 scale 배로 키운다. 줄이면 사진 전체가 들어올 때까지다 */
export const zoomFrame = (
  frame: PhotoFrame,
  ratio: number,
  scale: number,
  at: { x: number; y: number },
) => {
  const full = centerFrame(ratio).w;
  const whole = Math.min(Math.max(1, FRAME_RATIO / ratio), full * MAX_ZOOM);
  const w = Math.min(Math.max(frame.w / scale, full / MAX_ZOOM), whole);
  return fit(
    {
      x: frame.x + at.x * (frame.w - w),
      y: frame.y + at.y * (heightOf(frame.w, ratio) - heightOf(w, ratio)),
      w,
    },
    ratio,
  );
};

export const frameText = ({ x, y, w }: PhotoFrame) =>
  `#${[x, y, w].map((value) => Math.round(value * 10000)).join(',')}`;

/** 주소에 붙은 맞춘 자리. 없으면(전에 올린 사진) null */
export const frameOf = (url: string): PhotoFrame | null => {
  const [, x, y, w] = /#(-?\d{1,5}),(-?\d{1,5}),([1-9]\d{0,4})$/.exec(url) ?? [];
  return w ? { x: Number(x) / 10000, y: Number(y) / 10000, w: Number(w) / 10000 } : null;
};

/** 맞춘 자리를 뗀 주소 */
export const withoutFrame = (url: string) => url.replace(/#.*$/, '');
