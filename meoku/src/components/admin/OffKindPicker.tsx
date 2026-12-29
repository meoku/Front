// 메뉴 등록에서 휴일을 켠 날의 종류 고르기 (PC·휴대폰). 모양은 식당 안내의 [글]·[표]
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { offName } from '../../utils/menuWeek';

interface OffKindPickerProps {
  /** '월요일' */
  day: string;
  /** 휴무일인가. 아니면 공휴일 */
  closed: boolean;
  onChange: (closed: boolean) => void;
}

const OffKindPicker = ({ day, closed, onChange }: OffKindPickerProps) => (
  <div
    css={css`
      display: flex;
      justify-content: center;
      padding: 28px 0;
    `}
  >
    <div
      role="group"
      aria-label={`${day} 휴일 종류`}
      css={css`
        display: flex;
        padding: 4px;
        border-radius: 10px;
        background: var(--color_02);
      `}
    >
      {[false, true].map((value) => {
        const on = value === closed;
        return (
          <button
            key={String(value)}
            type="button"
            aria-pressed={on}
            onClick={() => !on && onChange(value)}
            css={css`
              width: 72px;
              height: ${isMobile ? 48 : 36}px;
              padding: 0;
              border: 0;
              border-radius: 7px;
              background: ${on ? 'var(--color_06)' : 'none'};
              font-family: inherit;
              font-size: var(--font_size_14);
              font-weight: var(--font_weight_bold);
              color: ${on ? 'var(--background_color_02)' : 'var(--color_05)'};
              cursor: pointer;
              &:focus-visible {
                outline: 2px solid var(--color_06);
                outline-offset: 1px;
              }
            `}
          >
            {offName(value ? 'C' : 'Y')}
          </button>
        );
      })}
    </div>
  </div>
);

export default OffKindPicker;
