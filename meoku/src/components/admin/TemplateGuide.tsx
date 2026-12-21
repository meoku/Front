import { css } from '@emotion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const WIDTH = 340;
const GAP = 16;

export interface GuideStep {
  title: string;
  text: string;
  /** 가리킬 요소의 data-guide 값 */
  target: string;
  /** 가리킬 요소가 없을 때 대신 가리킬 data-guide 값 */
  fallback?: string;
  /** 세로로 긴 요소면 옆에, 아니면 아래에 띄운다 */
  beside?: boolean;
}

interface AdminGuideProps {
  /** [다시 보지 않기]를 기억할 localStorage 키 */
  storageKey: string;
  label: string;
  steps: GuideStep[];
}

interface Place {
  top: number;
  left: number;
  /** 꼬리 위치 */
  arrow: { top: number; left: number };
  target: { top: number; left: number; width: number; height: number };
}

/**
 * 관리 화면 안내(BR-UX-0001). 단계마다 data-guide 가 붙은 요소 옆에 뜬다.
 * 가장 가까운 position: relative 부모를 기준으로 놓이므로 그 안에 둔다.
 */
const AdminGuide = ({ storageKey, label, steps }: AdminGuideProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);
  const [open, setOpen] = useState(() => localStorage.getItem(storageKey) !== 'Y');
  const [neverAgain, setNeverAgain] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);

  const current = steps[step - 1];
  const findTarget = () =>
    document.querySelector(`[data-guide="${current.target}"]`) ??
    document.querySelector(`[data-guide="${current.fallback}"]`);

  const update = () => {
    const base = ref.current?.offsetParent?.getBoundingClientRect();
    const rect = findTarget()?.getBoundingClientRect();
    if (!base || !rect) return;
    const target = {
      top: rect.top - base.top,
      left: rect.left - base.left,
      width: rect.width,
      height: rect.height,
    };
    let next: Place;
    if (current.beside) {
      // 세로로 긴 요일 칸은 옆에, 오른쪽에 자리가 없으면 왼쪽에 둔다
      const fitsRight = rect.right + GAP + WIDTH <= document.documentElement.clientWidth;
      const top = target.top + 48;
      const left = fitsRight ? target.left + target.width + GAP : target.left - GAP - WIDTH;
      next = { top, left, arrow: { top: 28, left: fitsRight ? -8 : WIDTH - 8 }, target };
    } else {
      const left = Math.min(target.left, base.width - WIDTH);
      const tip = target.left + Math.min(target.width / 2, 44) - left - 8;
      next = {
        top: target.top + target.height + GAP,
        left,
        arrow: { top: -8, left: Math.min(Math.max(tip, 20), WIDTH - 36) },
        target,
      };
    }
    setPlace((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  };

  // 편집하면 가리키는 요소가 움직이므로 다시 그릴 때마다 맞춘다
  useLayoutEffect(update);

  useEffect(() => {
    if (!open) return;
    findTarget()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    ref.current?.scrollIntoView({ block: 'nearest' });
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [step, open]);

  if (!open) return null;

  const close = () => {
    if (neverAgain) localStorage.setItem(storageKey, 'Y');
    setOpen(false);
  };
  const { title, text } = current;
  const isLast = step === steps.length;

  return (
    <>
      {place && (
        <div
          aria-hidden="true"
          style={place.target}
          css={css`
            position: absolute;
            z-index: 6;
            border-radius: var(--radius_card);
            box-shadow: 0 0 0 3px var(--color_01);
            pointer-events: none;
          `}
        />
      )}
      <div
        ref={ref}
        role="dialog"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
        }}
        style={place ? { top: place.top, left: place.left } : { visibility: 'hidden' }}
        css={css`
          position: absolute;
          z-index: 7;
          box-sizing: border-box;
          width: ${WIDTH}px;
          padding: var(--space_5);
          border-radius: var(--radius_widget);
          background: var(--color_06);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
          color: var(--background_color_02);
          p {
            margin: 0;
          }
          button {
            height: 36px;
            padding: 0 14px;
            border: 0;
            border-radius: var(--radius_mobile_sm);
            font-family: inherit;
            font-size: 13px;
            font-weight: var(--font_weight_bold);
            cursor: pointer;
          }
        `}
      >
        <span
          aria-hidden="true"
          style={place?.arrow}
          css={css`
            position: absolute;
            width: 16px;
            height: 16px;
            background: var(--color_06);
            transform: rotate(45deg);
          `}
        />
        <div aria-live="polite">
          <p
            css={css`
              font-size: var(--font_size_12);
              font-weight: var(--font_weight_bold);
              color: var(--color_03);
            `}
          >
            {step} / {steps.length}
          </p>
          <p
            css={css`
              && {
                margin-top: 6px;
              }
              font-size: 17px;
              font-weight: var(--font_weight_bold);
            `}
          >
            {title}
          </p>
          {text && (
            <p
              css={css`
                && {
                  margin-top: var(--space_2);
                }
                font-size: var(--font_size_14);
                color: var(--color_02);
              `}
            >
              {text}
            </p>
          )}
        </div>
        <div
          css={css`
            display: flex;
            align-items: center;
            gap: var(--space_2);
            margin-top: var(--space_4);
          `}
        >
          <label
            css={css`
              display: flex;
              align-items: center;
              gap: 6px;
              margin-right: auto;
              font-size: 13px;
              color: var(--color_02);
              cursor: pointer;
            `}
          >
            <input
              type="checkbox"
              checked={neverAgain}
              onChange={(e) => setNeverAgain(e.target.checked)}
              css={css`
                width: 16px;
                height: 16px;
              `}
            />
            다시 보지 않기
          </label>
          {!isLast && (
            <button
              type="button"
              onClick={close}
              css={css`
                background: none;
                color: var(--color_02);
              `}
            >
              닫기
            </button>
          )}
          <button
            type="button"
            onClick={isLast ? close : () => setStep(step + 1)}
            css={css`
              background: var(--background_color_02);
              color: var(--color_06);
            `}
          >
            {isLast ? '완료' : '다음'}
          </button>
        </div>
      </div>
    </>
  );
};

export default AdminGuide;
