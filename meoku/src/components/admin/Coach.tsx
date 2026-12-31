// 처음 안내 (design-spec.md 5절). 밝은 곳 말고는 어둡게 덮어 누를 수 없고, 창 크기는 단계마다 같다
import { css } from '@emotion/react';
import { KeyboardEvent, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMyAccount } from '../../hooks/useMyAccount';
import AdminButton from './AdminButton';

export interface CoachStep {
  /** 밝게 보일 곳. 없으면 fallback */
  target: () => Element | null | undefined;
  fallback?: () => Element | null | undefined;
  title: string;
  body: ReactNode;
  /** 창 자리: 밝은 곳 아래 / 오른쪽 / 아래(오른쪽 맞춤) */
  place: 'below' | 'right' | 'below-end';
}

const WIDTH = 400;
const HEIGHT = 326;
const GAP = 16 + 6; // 꼬리 16 + 흰 테두리 6

/** 화면·계정마다 기기에 기억한다. 끝까지 보거나 건너뛰면 다시 자동으로 나오지 않는다 */
export const useCoach = (screen: string) => {
  const { data: me } = useMyAccount();
  const key = me ? `coach:${screen}:${me.id}` : null;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (key && !localStorage.getItem(key)) setOpen(true);
  }, [key]);

  return {
    open,
    start: () => setOpen(true),
    finish: () => {
      if (key) localStorage.setItem(key, 'done');
      setOpen(false);
    },
  };
};

interface CoachProps {
  steps: CoachStep[];
  onClose: () => void;
}

const Coach = ({ steps, onClose }: CoachProps) => {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const step = steps[index];
  const last = index === steps.length - 1;

  // 밝은 곳을 화면 안으로 옮기고 자리를 잰다. 스크롤·크기가 바뀌면 다시 잰다
  useLayoutEffect(() => {
    const el = step.target() ?? step.fallback?.();
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const measure = () =>
      setRect((step.target() ?? step.fallback?.())?.getBoundingClientRect() ?? null);
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [index]);

  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('[data-next]')?.focus();
  }, [index]);

  // 초점은 안내 안에만 머문다. Esc 는 건너뛰기
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const buttons = [...(boxRef.current?.querySelectorAll<HTMLElement>('button') ?? [])];
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const next = (at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
    e.preventDefault();
    buttons[next]?.focus();
  };

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clamp = (v: number, max: number) => Math.max(16, Math.min(v, max - 16));
  let left = 16;
  let top = 16;
  let tail: { side: 'top' | 'left'; at: number } = { side: 'top', at: 30 };
  if (rect) {
    if (step.place === 'right') {
      left = clamp(rect.right + GAP, vw - WIDTH);
      top = clamp(rect.top, vh - HEIGHT);
      tail = { side: 'left', at: Math.min(HEIGHT - 30, Math.max(24, rect.top + 24 - top)) };
    } else {
      top = clamp(rect.bottom + GAP, vh - HEIGHT);
      left = clamp(step.place === 'below-end' ? rect.right - WIDTH : rect.left, vw - WIDTH);
      const anchor =
        step.place === 'below-end' ? rect.right - 40 : rect.left + Math.min(30, rect.width / 2);
      tail = { side: 'top', at: Math.min(WIDTH - 30, Math.max(24, anchor - left)) };
    }
  }

  return (
    <div
      onKeyDown={onKeyDown}
      css={css`
        position: fixed;
        inset: 0;
        z-index: 2000;
      `}
    >
      {/* 어두운 덮개. 밝은 곳은 구멍으로 남기고 흰 테두리 6 */}
      <div
        aria-hidden="true"
        css={css`
          position: fixed;
          box-sizing: border-box;
          border-radius: 12px;
          box-shadow:
            0 0 0 6px #fff,
            0 0 0 9999px rgba(17, 17, 17, 0.66);
          pointer-events: none;
        `}
        style={
          rect
            ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
            : { left: vw / 2, top: vh / 2, width: 0, height: 0 }
        }
      />
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="coach-title"
        css={css`
          position: fixed;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          width: ${WIDTH}px;
          height: ${HEIGHT}px;
          padding: 22px 24px 18px;
          border-radius: 15px;
          background: var(--background_color_02);
          box-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
          &::before {
            content: '';
            position: absolute;
            width: 16px;
            height: 16px;
            background: var(--background_color_02);
            transform: rotate(45deg);
            ${tail.side === 'top'
              ? `top: -8px; left: ${tail.at - 8}px;`
              : `left: -8px; top: ${tail.at - 8}px;`}
          }
        `}
        style={{ left, top }}
      >
        <p
          css={css`
            font-size: 13px;
            color: var(--color_05);
          `}
        >
          {index + 1} / {steps.length}
        </p>
        <h2
          id="coach-title"
          css={css`
            display: flex;
            align-items: flex-end;
            height: 54px;
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            line-height: 27px;
            color: var(--color_06);
            word-break: keep-all;
          `}
        >
          {step.title}
        </h2>
        <div
          css={css`
            height: 144px;
            margin-top: 10px;
            overflow: hidden;
            font-size: 15px;
            line-height: 1.6;
            color: var(--color_06);
            word-break: keep-all;
            b {
              font-weight: var(--font_weight_bold);
            }
            p + p {
              margin-top: 6px;
            }
          `}
        >
          {step.body}
        </div>
        <div
          css={css`
            display: flex;
            align-items: center;
            gap: 8px;
            margin-top: auto;
          `}
        >
          <AdminButton type="button" small onClick={onClose}>
            건너뛰기
          </AdminButton>
          {index > 0 && (
            <AdminButton
              type="button"
              small
              onClick={() => setIndex(index - 1)}
              css={css`
                margin-left: auto;
              `}
            >
              이전
            </AdminButton>
          )}
          <AdminButton
            type="button"
            small
            dark
            data-next
            onClick={() => (last ? onClose() : setIndex(index + 1))}
            css={css`
              margin-left: ${index > 0 ? 0 : 'auto'};
            `}
          >
            {last ? '시작하기' : '다음'}
          </AdminButton>
        </div>
      </div>
    </div>
  );
};

export default Coach;
