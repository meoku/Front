// 메뉴 등록 도구 줄 (design-spec.md 6절): 주 이동 · 템플릿 고르기 · [이 주 초기화][안내 다시 보기][미리보기][등록하기]. 높이 68
import { css } from '@emotion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReactNode } from 'react';
import AdminButton from './AdminButton';
import { dayCardIconButtonCss } from './DayCard';
import WeekPicker from './WeekPicker';
import { dangerCss, toolbarCss, toolButtonCss, toolPrimaryCss } from './adminStyles';

const arrowCss = [
  dayCardIconButtonCss,
  css`
    width: 40px;
    height: 40px;
    border-radius: 10px;
  `,
];

interface InputToolbarProps {
  /** 보고 있는 주의 아무 날 */
  date: Date;
  week: string;
  /** 12/21~25 */
  range: string;
  /** 주 목록에 적을 그 주의 날짜 */
  rangeOf?: (date: Date) => string;
  /** 템플릿 고르기 */
  template: ReactNode;
  onPrev?: () => void;
  onNext?: () => void;
  onPickWeek?: (date: Date) => void;
  onReset?: () => void;
  onGuide?: () => void;
  onPreview?: () => void;
  onRegister?: () => void;
  /** 등록한 날이나 적은 내용이 있으면 켜진다 */
  canReset?: boolean;
  /** 바뀐 것이 있으면 켜진다 */
  canRegister: boolean;
  /** 이미 등록한 주: 글자가 [수정하기]가 된다 */
  editing?: boolean;
  registering?: boolean;
  /** 임시 저장한 때. 없으면 글자를 보이지 않는다 */
  savedAt?: number | null;
  /** 템플릿을 저장한 적 없음: 흐리게 잠근다 */
  locked?: boolean;
}

const InputToolbar = ({
  date,
  week,
  range,
  rangeOf,
  template,
  onPrev,
  onNext,
  onPickWeek,
  onReset,
  onGuide,
  onPreview,
  onRegister,
  canReset = false,
  canRegister,
  editing = false,
  registering = false,
  savedAt = null,
  locked = false,
}: InputToolbarProps) => (
  <div data-coach="input-toolbar" aria-hidden={locked || undefined} css={toolbarCss}>
    <div
      css={css`
        display: flex;
        align-items: center;
        gap: 8px;
        height: 68px;
        padding: 0 40px;
        ${locked && 'opacity: 0.4; pointer-events: none;'}
      `}
    >
      <button
        type="button"
        aria-label="이전 주"
        tabIndex={locked ? -1 : undefined}
        onClick={onPrev}
        css={arrowCss}
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <WeekPicker
        date={date}
        week={week}
        range={range}
        rangeOf={rangeOf}
        onPick={onPickWeek}
        tabIndex={locked ? -1 : undefined}
      />
      <button
        type="button"
        aria-label="다음 주"
        tabIndex={locked ? -1 : undefined}
        onClick={onNext}
        css={arrowCss}
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>
      <span
        css={css`
          margin-left: 24px; /* 앞 묶음 간격 8 + 24 = 32 */
        `}
      >
        {template}
      </span>
      <span
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
        `}
      >
        {savedAt !== null && (
          <span
            css={css`
              font-size: 13px;
              color: var(--color_05);
              white-space: nowrap;
            `}
          >
            임시 저장됨 {new Date(savedAt).toTimeString().slice(0, 5)}
          </span>
        )}
        {/* 잘못 누르지 않게 주 이동·템플릿에서 멀리, 옆 버튼과도 32 띄운다 */}
        <AdminButton
          type="button"
          tabIndex={locked ? -1 : undefined}
          aria-disabled={!canReset}
          onClick={() => canReset && onReset?.()}
          css={[
            toolButtonCss,
            canReset && dangerCss,
            css`
              margin-right: 24px;
            `,
          ]}
        >
          이 주 초기화
        </AdminButton>
        <AdminButton
          type="button"
          tabIndex={locked ? -1 : undefined}
          onClick={onGuide}
          css={toolButtonCss}
        >
          안내 다시 보기
        </AdminButton>
        <AdminButton
          type="button"
          tabIndex={locked ? -1 : undefined}
          onClick={onPreview}
          css={toolButtonCss}
        >
          미리보기
        </AdminButton>
        {/* 상태 글자는 없다. 바뀐 것이 없으면 흐리다 */}
        <AdminButton
          type="button"
          primary
          tabIndex={locked ? -1 : undefined}
          aria-disabled={!canRegister || registering}
          onClick={() => canRegister && !registering && onRegister?.()}
          css={toolPrimaryCss}
        >
          {registering ? '등록 중' : editing ? '수정하기' : '등록하기'}
        </AdminButton>
      </span>
    </div>
  </div>
);

export default InputToolbar;
