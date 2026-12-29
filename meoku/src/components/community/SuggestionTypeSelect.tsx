// 제안의 종류로 목록을 거르는 칸. 이용자 화면과 관리 화면이 같이 쓴다 (BR-COMMUNITY-0023)
// 펼친 목록의 모양과 동작은 관리 화면의 TemplateSelect 와 같다
import { css } from '@emotion/react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { SuggestionType } from '../../api/communityApi';

const OPTIONS: { type?: SuggestionType; label: string }[] = [
  { label: '전체' },
  { type: 'ENCORE', label: '앵콜' },
  { type: 'NEW_MENU', label: '새 메뉴' },
];

interface SuggestionTypeSelectProps {
  /** 없으면 전체 */
  type?: SuggestionType;
  onChange: (type?: SuggestionType) => void;
  className?: string;
  /** 휴대폰 관리 화면: 줄의 오른쪽 끝에 놓고 고르는 줄이 48 */
  large?: boolean;
}

const SuggestionTypeSelect = ({ type, onChange, className, large }: SuggestionTypeSelectProps) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = OPTIONS.findIndex((option) => option.type === type);
  const Chevron = open ? ChevronUp : ChevronDown;

  // 바깥을 누르면 닫힌다
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const show = () => {
    setActive(selected);
    setOpen(true);
  };

  const pick = (index: number) => {
    setOpen(false);
    if (index !== selected) onChange(OPTIONS[index].type);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (e.key === 'Escape' ? !open : !['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key))
      return;
    e.preventDefault();
    if (e.key === 'Escape') setOpen(false);
    else if (!open) show();
    else if (e.key === 'ArrowDown') setActive((active + 1) % OPTIONS.length);
    else if (e.key === 'ArrowUp') setActive((active + OPTIONS.length - 1) % OPTIONS.length);
    else pick(active);
  };

  return (
    <div
      ref={boxRef}
      className={className}
      css={css`
        position: relative;
        flex: none;
        width: ${isMobile ? 80 : 104}px;
        height: 44px;
      `}
    >
      <button
        type="button"
        role="combobox"
        aria-label="제안 종류"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={(e) => {
          // 사파리는 눌러도 초점을 주지 않아 Esc 와 화살표가 안 먹는다
          e.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          height: 100%;
          padding: ${isMobile ? '0 6px 0 10px' : '0 12px 0 14px'};
          border: 1px solid ${open ? 'var(--color_06)' : 'var(--color_03)'};
          border-radius: 10px;
          background: var(--background_color_02);
          font-family: inherit;
          font-size: var(--font_size_14);
          white-space: nowrap;
          color: var(--color_06);
          cursor: pointer;
          &:focus-visible {
            outline: 2px solid var(--color_06);
            outline-offset: 1px;
          }
        `}
      >
        {OPTIONS[selected].label}
        <Chevron size={16} aria-hidden="true" />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="제안 종류"
          css={css`
            position: absolute;
            top: calc(100% + 4px);
            ${large ? 'right: 0' : 'left: 0'};
            z-index: 21;
            box-sizing: border-box;
            width: 104px;
            margin: 0;
            padding: 4px;
            list-style: none;
            border: var(--border_default);
            border-radius: 10px;
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          `}
        >
          {OPTIONS.map(({ label }, i) => (
            <li
              key={label}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selected}
              // 누르는 동안 칸의 초점을 지켜 키보드 이동이 이어지게 한다
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(i)}
              css={css`
                display: flex;
                align-items: center;
                justify-content: space-between;
                height: ${large ? 48 : isMobile ? 44 : 36}px;
                padding: 0 10px;
                border-radius: 6px;
                font-size: var(--font_size_14);
                font-weight: ${i === selected
                  ? 'var(--font_weight_bold)'
                  : 'var(--font_weight_regular)'};
                white-space: nowrap;
                color: var(--color_06);
                background: ${i === active ? 'var(--color_02)' : 'transparent'};
                cursor: pointer;
              `}
            >
              {label}
              {i === selected && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SuggestionTypeSelect;
