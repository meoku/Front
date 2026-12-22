// 메뉴 등록 도구 줄 (design-spec.md 6절): 주 이동 · 템플릿 고르기 · [안내 다시 보기][미리보기][등록하기]. 높이 68
import { css } from '@emotion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ReactNode } from 'react';
import AdminButton from './AdminButton';
import { dayCardIconButtonCss } from './DayCard';
import { toolbarCss, toolButtonCss, toolPrimaryCss } from './adminStyles';

const arrowCss = [
  dayCardIconButtonCss,
  css`
    width: 40px;
    height: 40px;
    border-radius: 10px;
  `,
];

interface InputToolbarProps {
  week: string;
  /** 12/21~25 */
  range: string;
  /** 템플릿 고르기 */
  template: ReactNode;
  onPrev?: () => void;
  onNext?: () => void;
  onThisWeek?: () => void;
  onGuide?: () => void;
  onPreview?: () => void;
  onRegister?: () => void;
  /** 등록할 것이 있으면 [등록하기]가 켜진다 */
  canRegister: boolean;
  registering?: boolean;
  /** 템플릿을 저장한 적 없음: 흐리게 잠근다 */
  locked?: boolean;
}

const InputToolbar = ({
  week,
  range,
  template,
  onPrev,
  onNext,
  onThisWeek,
  onGuide,
  onPreview,
  onRegister,
  canRegister,
  registering = false,
  locked = false,
}: InputToolbarProps) => (
  <div data-coach="input-toolbar" aria-hidden={locked || undefined} css={toolbarCss}>
    <div
      css={css`
        display: flex;
        align-items: center;
        gap: 8px;
        width: 1308px;
        max-width: calc(100% - 40px);
        height: 68px;
        margin: 0 auto;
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
      {/* 주 글자: 104×40 고정, 누르면 이번 주로 (audit 83) */}
      <button
        type="button"
        aria-label={`${week}${range ? ` ${range}` : ''}, 이번 주로`}
        tabIndex={locked ? -1 : undefined}
        onClick={onThisWeek}
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 104px;
          height: 40px;
          padding: 0;
          border: 0;
          background: none;
          font-family: inherit;
          white-space: nowrap;
          cursor: pointer;
        `}
      >
        <b
          css={css`
            font-size: 17px;
            line-height: 20px;
            font-weight: var(--font_weight_bold);
            color: #000;
          `}
        >
          {week}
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
        {/* 상태 글자는 없다. 등록할 것이 없으면 흐리다 */}
        <AdminButton
          type="button"
          primary
          tabIndex={locked ? -1 : undefined}
          aria-disabled={!canRegister || registering}
          onClick={() => canRegister && !registering && onRegister?.()}
          css={toolPrimaryCss}
        >
          {registering ? '등록 중' : '등록하기'}
        </AdminButton>
      </span>
    </div>
  </div>
);

export default InputToolbar;
