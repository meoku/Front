// 공지 종료일 버튼과 달력 (SCR-NOTICE-0005, BR-NOTICE-0012). 비우면 계속 게시
import { css } from '@emotion/react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { addDays, addMonth, endLabel, lastEndDate, partsOf, ymd } from '../../utils/noticeEnd';

const WEEK = ['월', '화', '수', '목', '금', '토', '일'];
const MOVES: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

const focusCss = css`
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 1px;
  }
`;

const quickCss = css`
  flex: 1;
  height: 28px;
  padding: 0;
  border: var(--border_default);
  border-radius: 14px;
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_12);
  color: var(--color_06);
  white-space: nowrap;
  cursor: pointer;
  &[aria-pressed='true'] {
    border-color: var(--color_06);
    background: var(--color_06);
    font-weight: var(--font_weight_bold);
    color: var(--background_color_02);
  }
  ${focusCss};
`;

const arrowCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 32px;
  height: 32px;
  padding: 0;
  border: var(--border_default);
  border-radius: 6px;
  background: var(--background_color_02);
  color: var(--color_05);
  cursor: pointer;
  &:hover {
    background: var(--color_02);
  }
  &[aria-disabled='true'] {
    background: var(--background_color_02);
    color: var(--color_03);
    cursor: not-allowed;
  }
  ${focusCss};
`;

/** 누르는 곳은 칸 전체, 보이는 칸은 줄 높이와 상관없이 32×28 */
const dayCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 100%;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  font-variant-numeric: tabular-nums;
  color: var(--color_06);
  cursor: pointer;
  > span {
    box-sizing: border-box;
    width: 32px;
    height: 28px;
    border: 1px solid transparent;
    border-radius: 8px;
    line-height: 26px;
  }
  &:hover > span {
    background: var(--color_02);
  }
  &[aria-current='date'] > span {
    border-color: var(--color_05);
    font-weight: var(--font_weight_bold);
  }
  &:disabled {
    color: var(--color_04);
    cursor: not-allowed;
    > span {
      background: none;
    }
  }
  &[aria-pressed='true'] > span {
    border-color: var(--color_06);
    background: var(--color_06);
    font-weight: var(--font_weight_bold);
    color: var(--background_color_02);
  }
  &:focus-visible {
    outline: none;
    > span {
      outline: 2px solid var(--color_06);
      outline-offset: 1px;
    }
  }
`;

interface EndDatePickerProps {
  value: string;
  today: string;
  describedBy: string;
  onChange: (value: string) => void;
}

const EndDatePicker = ({ value, today, describedBy, onChange }: EndDatePickerProps) => {
  // 열려 있을 때 화살표로 옮기는 날. 이날이 든 달이 보인다. 닫혀 있으면 null
  const [cursor, setCursor] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  const open = cursor !== null;
  const last = lastEndDate(today);
  const clamp = (date: string) => (date < today ? today : date > last ? last : date);

  // 바깥을 누르면 닫힌다
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setCursor(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  // 열었을 때는 고른 날(없으면 오늘), 화살표 키로 옮기면 그날에 초점을 둔다. 달이 바뀌면 새로 그린 뒤에 찾는다
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (boxRef.current?.querySelector(`[data-date="${cursor}"]`) as HTMLElement | null)?.focus();
  }, [cursor]);

  const show = () => {
    moved.current = true;
    setCursor(clamp(value || today));
  };
  const shut = () => {
    setCursor(null);
    buttonRef.current?.focus();
  };
  const pick = (next: string) => {
    shut();
    onChange(next);
  };
  const onDayKey = (e: KeyboardEvent) => {
    const by = MOVES[e.key];
    if (!by || !cursor) return;
    e.preventDefault();
    const next = clamp(addDays((e.target as HTMLElement).dataset.date ?? cursor, by));
    moved.current = next !== cursor;
    setCursor(next);
  };

  const [year, month] = partsOf(cursor ?? today);
  const first = ymd(year, month, 1);
  const lead = (new Date(first).getUTCDay() + 6) % 7;
  const days = partsOf(ymd(year, month + 1, 0))[2];
  const canPrev = first > today;
  const canNext = ymd(year, month + 1, 1) <= last;
  const quick = [
    ['계속 게시', ''],
    ['오늘까지', today],
    ['일주일', addDays(today, 6)],
    ['한 달', addMonth(today)],
  ];
  const Arrow = open ? ChevronUp : ChevronDown;

  return (
    <div
      ref={boxRef}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        // 미리보기의 고치는 칸까지 닫히지 않게 한다
        e.preventDefault();
        e.stopPropagation();
        shut();
      }}
      // Tab 으로 지나가면 닫는다. 가려진 줄로 초점이 가지 않게 한다
      onBlur={(e) => {
        if (e.relatedTarget && !boxRef.current?.contains(e.relatedTarget)) setCursor(null);
      }}
      css={css`
        position: relative;
        flex: none;
      `}
    >
      {/* 132 고정: 글자가 바뀌어도 자리가 그대로다 */}
      <button
        ref={buttonRef}
        type="button"
        data-guide-field="n-end"
        aria-label={`공지 종료일 ${endLabel(value, today)}`}
        aria-describedby={describedBy}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setCursor(null) : show())}
        css={css`
          box-sizing: border-box;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 132px;
          height: 28px;
          padding: 0 6px 0 8px;
          border: var(--border_default);
          border-radius: 6px;
          background: var(--background_color_02);
          font-family: inherit;
          font-size: 13px;
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
          white-space: nowrap;
          cursor: pointer;
          &:hover {
            background: var(--color_02);
          }
          ${focusCss};
        `}
      >
        {endLabel(value, today)}
        <Arrow size={14} color="var(--color_05)" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="공지 종료일 고르기"
          // 빈 곳이나 못 고르는 날을 눌러도 초점이 상자에 남아 Esc 로 닫힌다
          tabIndex={-1}
          css={css`
            outline: none;
            position: absolute;
            top: 32px;
            right: 0;
            z-index: 30;
            box-sizing: border-box;
            width: 270px;
            padding: 8px;
            border: var(--border_default);
            border-radius: 10px;
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          `}
        >
          <div
            css={css`
              display: flex;
              gap: 6px;
            `}
          >
            {quick.map(([name, date]) => (
              <button
                key={name}
                type="button"
                aria-pressed={date === value}
                onClick={() => pick(date)}
                css={quickCss}
              >
                {name}
              </button>
            ))}
          </div>
          <div
            css={css`
              display: flex;
              align-items: center;
              justify-content: space-between;
              height: 32px;
              margin: 12px 0 4px;
              font-size: var(--font_size_16);
              font-weight: var(--font_weight_bold);
              color: var(--color_06);
            `}
          >
            <button
              type="button"
              aria-label="이전 달"
              aria-disabled={!canPrev}
              onClick={() => canPrev && setCursor(clamp(ymd(year, month - 1, 1)))}
              css={arrowCss}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span aria-live="polite">
              {year}년 {month}월
            </span>
            <button
              type="button"
              aria-label="다음 달"
              aria-disabled={!canNext}
              onClick={() => canNext && setCursor(ymd(year, month + 1, 1))}
              css={arrowCss}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div
            aria-hidden="true"
            css={css`
              display: grid;
              grid-template-columns: repeat(7, 36px);
              height: 20px;
              font-size: var(--font_size_12);
              font-weight: var(--font_weight_regular);
              line-height: 20px;
              text-align: center;
              color: var(--color_05);
            `}
          >
            {WEEK.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
          {/* 높이 180을 그 달의 줄 수로 나눈다: 달을 넘겨도 상자가 그대로고 아래가 비지 않는다 */}
          <div
            onKeyDown={onDayKey}
            css={css`
              display: grid;
              grid-template-columns: repeat(7, 36px);
              grid-auto-rows: 1fr;
              height: 180px;
            `}
          >
            {Array.from({ length: days }, (_, i) => {
              const date = ymd(year, month, i + 1);
              return (
                <button
                  key={date}
                  type="button"
                  data-date={date}
                  aria-label={`${month}월 ${i + 1}일 ${WEEK[(lead + i) % 7]}요일`}
                  aria-current={date === today ? 'date' : undefined}
                  aria-pressed={date === value}
                  disabled={date < today || date > last}
                  // Tab 은 한 번만 멈추고 날 사이는 화살표로 옮긴다
                  tabIndex={date === cursor ? 0 : -1}
                  onClick={() => pick(date)}
                  css={dayCss}
                  style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
                >
                  <span>{i + 1}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default EndDatePicker;
