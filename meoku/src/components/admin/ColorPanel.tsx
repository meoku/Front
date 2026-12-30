// 글자색 창의 안쪽: 기본 색, 최근에 쓴 색, 직접 고르기 (SCR-NOTICE-0005)
import { css } from '@emotion/react';
import { Check } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { isMobile, isSafari } from 'react-device-detect';
import { Color, isCustomColor, NamedColor } from '../../utils/richText';
import { isVisibleColor, loadRecentColors, rememberColor } from '../../utils/textColor';
import { colorCss } from '../common/RichText';
import { ERROR } from './adminStyles';
import { guideButtonCss } from './guideStyles';

const NAMES: Record<NamedColor, string> = {
  red: '빨강',
  orange: '주황',
  brown: '갈색',
  green: '초록',
  teal: '청록',
  blue: '파랑',
  purple: '보라',
  pink: '분홍',
  gray: '회색',
};
const PALETTE: (NamedColor | undefined)[] = [undefined, ...(Object.keys(NAMES) as NamedColor[])];

const nameOf = (color?: Color) =>
  !color ? '기본' : isCustomColor(color) ? `직접 고른 색 ${color}` : NAMES[color as NamedColor];
/** 편집기의 색 값(CSS)으로 이름을 찾는다 */
export const colorName = (value: string) =>
  nameOf(PALETTE.find((color) => color && colorCss(color) === value) ?? (value as Color));

const CELL = isMobile ? 48 : 36;
const gridCss = css`
  display: grid;
  grid-template-columns: repeat(5, ${CELL}px);
  justify-content: ${isMobile ? 'space-between' : 'start'};
`;
const swatchCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${CELL}px;
  height: ${CELL}px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--background_color_02);
  cursor: pointer;
  &:hover {
    background: var(--color_02);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;
const dotCss = css`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: ${isMobile ? 32 : 24}px;
  height: ${isMobile ? 32 : 24}px;
  border-radius: 50%;
`;

interface ColorPanelProps {
  /** 지금 색 (CSS 값) */
  value: string;
  /** 고르면 창이 닫힌다 */
  onPick: (value: string) => void;
  /** PC: 색깔판에서 움직이는 동안 글자에 바로 보인다 */
  onTry: (value: string) => void;
  /** PC: 색깔판이 닫혔다 */
  onTried: () => void;
  /** PC: 안 보이는 색이라 막았다. 색깔판을 닫는 누름에 까닭까지 사라지지 않게 한다 */
  onBlock: (blocked: boolean) => void;
}

const ColorPanel = ({ value, onPick, onTry, onTried, onBlock }: ColorPanelProps) => {
  const id = useId();
  const [recent] = useState(loadRecentColors);
  const [tooLight, setTooLight] = useState(false);
  const [start] = useState<string>(
    () => (isCustomColor(value) ? value : recent.find(isCustomColor)) ?? '#1f5fe0',
  );
  /** 색깔판에서 골랐지만 아직 쓰지 않은 색 */
  const [chosen, setChosen] = useState<Color | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const handlers = useRef({ onPick, onTry, onTried, onBlock });
  handlers.current = { onPick, onTry, onTried, onBlock };

  // React 의 onChange 는 움직일 때마다 온다. 색깔판이 닫힌 때(change)를 따로 알아야 한다
  useEffect(() => {
    const input = inputRef.current!;
    let tried: Color | null = null;
    const onInput = () => {
      const color = input.value.toLowerCase();
      if (!isCustomColor(color)) return;
      const visible = isVisibleColor(color);
      setTooLight(!visible);
      handlers.current.onBlock(!visible);
      // 초점이 이 칸에 있으면(휴대폰, 키보드) 글을 바꿀 때 색깔판이 닫힐 수 있고,
      // Safari 는 다 고른 때를 알 수 없다. 버튼으로 확정한다
      if (isMobile || isSafari || document.activeElement === input)
        return setChosen(visible ? color : null);
      if (!visible) return;
      tried = color;
      handlers.current.onTry(color);
    };
    const onChange = () => {
      if (!tried) return;
      rememberColor(tried);
      tried = null;
      handlers.current.onBlock(!isVisibleColor(input.value));
      handlers.current.onTried();
    };
    input.addEventListener('input', onInput);
    input.addEventListener('change', onChange);
    return () => {
      input.removeEventListener('input', onInput);
      input.removeEventListener('change', onChange);
      if (tried) rememberColor(tried);
    };
  }, []);

  const swatch = (color?: Color) => {
    const cssValue = colorCss(color) ?? '';
    return (
      <button
        key={color ?? 'base'}
        type="button"
        aria-label={nameOf(color)}
        title={nameOf(color)}
        aria-pressed={cssValue === value}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (color) rememberColor(color);
          onPick(cssValue);
        }}
        css={swatchCss}
      >
        <span css={dotCss} style={{ background: cssValue || 'var(--color_06)' }}>
          {cssValue === value && (
            <Check
              size={16}
              strokeWidth={3}
              aria-hidden="true"
              // 옅은 색 위에서도 보인다
              style={{ filter: 'drop-shadow(0 0 1px rgba(0, 0, 0, 0.6))' }}
            />
          )}
        </span>
      </button>
    );
  };

  return (
    <>
      <div role="group" aria-label="기본 색" css={gridCss}>
        {PALETTE.map(swatch)}
      </div>
      {recent.length > 0 && (
        <>
          <div
            id={`${id}-recent`}
            css={css`
              padding: 8px 6px 2px;
              font-size: var(--font_size_12);
              line-height: 18px;
              color: var(--color_05);
            `}
          >
            최근에 쓴 색
          </div>
          <div role="group" aria-labelledby={`${id}-recent`} css={gridCss}>
            {recent.map(swatch)}
          </div>
        </>
      )}
      <div
        role="alert"
        id={`${id}-error`}
        css={css`
          padding: 8px 6px 0;
          font-size: var(--font_size_12);
          line-height: 18px;
          word-break: keep-all;
          color: ${ERROR};
          &:empty {
            display: none;
          }
        `}
      >
        {tooLight && '너무 밝아서 글자가 안 보여요. 더 진한 색을 골라 주세요.'}
      </div>
      <label
        // PC: 초점이 글 칸에 남아야 고른 글자가 그대로 보인다
        onMouseDown={(e) => !isMobile && e.preventDefault()}
        css={css`
          position: relative;
          display: flex;
          align-items: center;
          gap: 8px;
          height: ${isMobile ? 48 : 40}px;
          margin-top: 4px;
          padding: 0 ${isMobile ? 8 : 6}px;
          border-radius: 6px;
          font-size: ${isMobile ? 16 : 14}px;
          color: var(--color_06);
          cursor: pointer;
          &:hover {
            background: var(--color_02);
          }
          &:has(:focus-visible) {
            outline: 2px solid var(--color_06);
            outline-offset: -2px;
          }
        `}
      >
        <span
          aria-hidden="true"
          css={[
            dotCss,
            css`
              background: ${chosen ?? 'conic-gradient(red, #ff0, lime, aqua, blue, #f0f, red)'};
            `,
          ]}
        />
        직접 고르기
        {/* 줄 전체가 브라우저의 색깔판을 연다 */}
        <input
          ref={inputRef}
          type="color"
          defaultValue={start}
          aria-invalid={tooLight}
          aria-describedby={`${id}-error`}
          css={css`
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            opacity: 0;
            cursor: pointer;
          `}
        />
      </label>
      {chosen && (
        <button
          type="button"
          onClick={() => {
            rememberColor(chosen);
            onPick(chosen);
          }}
          css={[
            guideButtonCss(),
            css`
              width: 100%;
              height: ${isMobile ? 48 : 40}px;
              margin-top: 4px;
            `,
          ]}
        >
          이 색 쓰기
        </button>
      )}
    </>
  );
};

export default ColorPanel;
