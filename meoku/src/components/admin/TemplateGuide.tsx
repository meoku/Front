import { css } from '@emotion/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const HIDDEN_KEY = 'templateGuideHidden';
const WIDTH = 340;
const GAP = 16;

const STEPS = [
  { title: '식사를 정해요', text: '점심, 저녁처럼 하루에 나오는 식사예요.' },
  { title: '요일 하나를 먼저 만들어요', text: '코너 이름과 메인·사이드를 정해요.' },
  { title: '[+]로 요일을 추가해요', text: '앞 요일이 복사돼요.' },
  { title: '[템플릿 저장]을 눌러요', text: '' },
];

interface Place {
  top: number;
  left: number;
  /** 꼬리 위치 */
  arrow: { top: number; left: number };
  target: { top: number; left: number; width: number; height: number };
}

/**
 * 템플릿 화면 안내 4단계. data-guide="1"~"4" 가 붙은 요소 옆에 뜬다.
 * 가장 가까운 position: relative 부모를 기준으로 놓이므로 그 안에 둔다.
 */
const TemplateGuide = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);
  const [open, setOpen] = useState(() => localStorage.getItem(HIDDEN_KEY) !== 'Y');
  const [neverAgain, setNeverAgain] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);

  // 요일 7개가 다 있으면 [+]가 없으므로 요일 카드를 가리킨다
  const findTarget = () =>
    document.querySelector(`[data-guide="${step}"]`) ?? document.querySelector('[data-guide="2"]');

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
    if (step === 2 || step === 3) {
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
    if (neverAgain) localStorage.setItem(HIDDEN_KEY, 'Y');
    setOpen(false);
  };
  const { title, text } = STEPS[step - 1];
  const isLast = step === STEPS.length;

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
        aria-label="템플릿 안내"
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
            {step} / {STEPS.length}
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

export default TemplateGuide;
