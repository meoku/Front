// 브라우저 기본 select 대신 직접 그린 펼침 목록. 모양과 동작은 관리 화면의 TemplateSelect 와 같다
import { css, SerializedStyles } from '@emotion/react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';

interface SelectBoxProps<T> {
  /** 읽어 주는 이름 */
  label: string;
  options: { value: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
  /** 칸의 폭과 자리 */
  className?: string;
  /** 닫힌 모습을 바꿀 때 */
  buttonCss?: SerializedStyles;
  /** 목록의 폭과 자리를 바꿀 때 */
  listCss?: SerializedStyles;
  chevronSize?: number;
  /** 고르는 줄의 높이 */
  itemHeight?: number;
}

const SelectBox = <T,>({
  label,
  options,
  value,
  onChange,
  className,
  buttonCss,
  listCss,
  chevronSize = 16,
  itemHeight = isMobile ? 44 : 36,
}: SelectBoxProps<T>) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.findIndex((option) => option.value === value);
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
    if (options[index].disabled) return;
    setOpen(false);
    if (index !== selected) onChange(options[index].value);
  };

  // 화살표는 못 고르는 줄을 건너뛴다
  const move = (step: number) => {
    let next = active;
    do next = (next + step + options.length) % options.length;
    while (options[next].disabled && next !== active);
    setActive(next);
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
    else if (e.key === 'ArrowDown') move(1);
    else if (e.key === 'ArrowUp') move(-1);
    else pick(active);
  };

  return (
    <div
      ref={boxRef}
      className={className}
      css={css`
        position: relative;
        flex: none;
      `}
    >
      <button
        type="button"
        role="combobox"
        aria-label={label}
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
        css={[
          css`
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
          `,
          buttonCss,
        ]}
      >
        {options[selected]?.label}
        <Chevron size={chevronSize} aria-hidden="true" />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          css={[
            css`
              position: absolute;
              top: calc(100% + 4px);
              left: 0;
              z-index: 21;
              box-sizing: border-box;
              width: max-content;
              min-width: 100%;
              margin: 0;
              padding: 4px;
              list-style: none;
              border: var(--border_default);
              border-radius: 10px;
              background: var(--background_color_02);
              box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
            `,
            listCss,
          ]}
        >
          {options.map((option, i) => (
            <li
              key={option.label}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selected}
              aria-disabled={option.disabled || undefined}
              // 누르는 동안 칸의 초점을 지켜 키보드 이동이 이어지게 한다
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => !option.disabled && setActive(i)}
              onClick={() => pick(i)}
              css={css`
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                height: ${itemHeight}px;
                padding: 0 10px;
                border-radius: 6px;
                font-size: var(--font_size_14);
                font-weight: ${i === selected
                  ? 'var(--font_weight_bold)'
                  : 'var(--font_weight_regular)'};
                white-space: nowrap;
                color: ${option.disabled ? 'var(--color_04)' : 'var(--color_06)'};
                background: ${i === active ? 'var(--color_02)' : 'transparent'};
                cursor: ${option.disabled ? 'not-allowed' : 'pointer'};
              `}
            >
              {option.label}
              {i === selected && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SelectBox;
