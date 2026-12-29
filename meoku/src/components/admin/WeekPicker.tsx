// 메뉴 등록 도구 줄의 주 글자. 누르면 달마다 주 목록이 열려 먼 주로 바로 간다
import { css } from '@emotion/react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { usePopupBack } from '../../hooks/usePopupBack';
import { getWeekOfMonth, weeksOfMonth } from '../../utils/dateUtils';
import AdminButton from './AdminButton';
import { dayCardIconButtonCss } from './DayCard';

const monthArrowCss = [
  dayCardIconButtonCss,
  css`
    width: ${isMobile ? 48 : 32}px;
    height: ${isMobile ? 48 : 32}px;
  `,
];

interface WeekPickerProps {
  /** 보고 있는 주의 아무 날 */
  date: Date;
  week: string;
  /** 12/21~25 */
  range: string;
  /** 목록에 적을 그 주의 날짜 */
  rangeOf?: (date: Date) => string;
  onPick?: (date: Date) => void;
  tabIndex?: number;
}

const WeekPicker = ({ date, week, range, rangeOf, onPick, tabIndex }: WeekPickerProps) => {
  // 열려 있을 때 보고 있는 달의 1일. 닫혀 있으면 null
  const [month, setMonth] = useState<Date | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const open = month !== null;
  usePopupBack(() => setMonth(null), isMobile && open);

  // 바깥을 누르면 닫힌다
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setMonth(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const show = () => {
    // 달이 걸친 주는 수요일이 있는 달의 주다
    const wednesday = new Date(date);
    wednesday.setDate(date.getDate() - ((date.getDay() + 6) % 7) + 2);
    setMonth(new Date(wednesday.getFullYear(), wednesday.getMonth(), 1));
  };
  const pick = (next: Date) => {
    setMonth(null);
    buttonRef.current?.focus();
    onPick?.(next);
  };
  const moveMonth = (by: number) =>
    setMonth((prev) => prev && new Date(prev.getFullYear(), prev.getMonth() + by, 1));

  const Arrow = open ? ChevronUp : ChevronDown;

  return (
    <div
      ref={boxRef}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        setMonth(null);
        buttonRef.current?.focus();
      }}
      css={css`
        position: relative;
      `}
    >
      {/* 104×40(휴대폰 160×48) 고정: 글자가 바뀌어도 화살표가 움직이지 않는다 */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${week}${range ? ` ${range}` : ''}, 다른 주 고르기`}
        aria-haspopup="dialog"
        aria-expanded={open}
        tabIndex={tabIndex}
        onClick={() => (open ? setMonth(null) : show())}
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: ${isMobile ? 160 : 104}px;
          height: ${isMobile ? 48 : 40}px;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: none;
          font-family: inherit;
          white-space: nowrap;
          cursor: pointer;
          &:hover {
            background: var(--color_02);
          }
        `}
      >
        <b
          css={css`
            display: flex;
            align-items: center;
            gap: 2px;
            font-size: 17px;
            line-height: 20px;
            font-weight: var(--font_weight_bold);
            color: #000;
          `}
        >
          {week}
          <Arrow size={14} color="var(--color_05)" aria-hidden="true" />
        </b>
        <span
          css={css`
            font-size: var(--font_size_12);
            line-height: 16px;
            color: var(--color_05);
            font-variant-numeric: tabular-nums;
          `}
        >
          {range}
        </span>
      </button>
      {month && (
        <div
          role="dialog"
          aria-label="주 고르기"
          css={css`
            position: absolute;
            top: calc(100% + 4px);
            left: 50%;
            z-index: 30;
            box-sizing: border-box;
            /* PC는 양옆 화살표까지의 폭, 휴대폰은 "2026년 12월"이 한 줄에 들어가는 폭 */
            width: ${isMobile ? 256 : 200}px;
            padding: 8px;
            border: var(--border_default);
            border-radius: 10px;
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
            transform: translateX(-50%);
          `}
        >
          <div
            css={css`
              display: flex;
              align-items: center;
              justify-content: space-between;
              height: ${isMobile ? 48 : 40}px;
              font-size: var(--font_size_16);
              font-weight: var(--font_weight_bold);
              color: var(--color_06);
            `}
          >
            <button
              type="button"
              aria-label="이전 달"
              onClick={() => moveMonth(-1)}
              css={monthArrowCss}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <span aria-live="polite">
              {month.getFullYear()}년 {month.getMonth() + 1}월
            </span>
            <button
              type="button"
              aria-label="다음 달"
              onClick={() => moveMonth(1)}
              css={monthArrowCss}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          {/* 다섯 줄 높이 고정: 주가 네 개인 달로 넘겨도 버튼이 움직이지 않는다 */}
          <ul
            css={css`
              height: ${isMobile ? 240 : 200}px;
              margin: 4px 0;
              padding: 0;
              list-style: none;
            `}
          >
            {weeksOfMonth(month).map((wednesday) => {
              const name = getWeekOfMonth(wednesday);
              const selected =
                Math.abs(wednesday.getTime() - date.getTime()) < 7 * 86400000 && name === week;
              return (
                <li key={wednesday.getTime()}>
                  <button
                    type="button"
                    aria-current={selected || undefined}
                    onClick={() => pick(wednesday)}
                    css={css`
                      display: flex;
                      align-items: center;
                      gap: 8px;
                      width: 100%;
                      height: ${isMobile ? 48 : 40}px;
                      padding: 0 8px;
                      border: 0;
                      border-radius: 6px;
                      background: none;
                      font-family: inherit;
                      font-size: var(--font_size_14);
                      font-weight: ${selected
                        ? 'var(--font_weight_bold)'
                        : 'var(--font_weight_regular)'};
                      color: var(--color_06);
                      cursor: pointer;
                      &:hover,
                      &:focus-visible {
                        background: var(--color_02);
                      }
                    `}
                  >
                    {name}
                    <span
                      css={css`
                        color: var(--color_05);
                        font-variant-numeric: tabular-nums;
                      `}
                    >
                      {rangeOf?.(wednesday)}
                    </span>
                    {selected && (
                      <Check
                        size={14}
                        aria-hidden="true"
                        css={css`
                          margin-left: auto;
                        `}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <AdminButton
            type="button"
            small
            onClick={() => pick(new Date())}
            css={css`
              width: 100%;
              height: ${isMobile ? '48px' : undefined};
            `}
          >
            이번 주로
          </AdminButton>
        </div>
      )}
    </div>
  );
};

export default WeekPicker;
