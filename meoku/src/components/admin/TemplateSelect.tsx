// 템플릿 고르기 상자 (design-spec.md 6절, audit 83): 브라우저 기본 select 대신 직접 그린 펼침 목록. 180×40 고정
import { css } from '@emotion/react';
import { Check, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { usePopupBack } from '../../hooks/usePopupBack';

interface Option {
  templateId: number;
  templateName: string;
}

interface TemplateSelectProps {
  options: Option[];
  value: number;
  onChange?: (id: number) => void;
  /** 같은 크기로 잠그고 열지 않는다 */
  locked?: boolean;
  /** 잠긴 까닭: 마우스를 올리면 보인다 */
  lockReason?: string;
  /** 흐린 도구 줄 안에서는 -1로 초점을 막는다 */
  tabIndex?: number;
}

const ellipsisCss = css`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

/** PC는 180 고정, 휴대폰은 한 줄을 다 쓴다 */
const boxWidth = isMobile ? '100%' : '180px';

const TemplateSelect = ({
  options,
  value,
  onChange,
  locked = false,
  lockReason,
  tabIndex,
}: TemplateSelectProps) => {
  const [open, setOpen] = useState(false);
  usePopupBack(() => setOpen(false), isMobile && open);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.templateId === value),
  );
  const selected = options[selectedIndex];

  // 바깥을 누르면 닫힌다
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  // 목록이 길면 화살표로 옮긴 줄이 보이게 따라간다
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, listId]);

  const show = () => {
    if (locked || options.length === 0) return;
    setActive(selectedIndex);
    setOpen(true);
  };

  const pick = (index: number) => {
    setOpen(false);
    const id = options[index]?.templateId;
    if (id != null && id !== value) onChange?.(id);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div
      ref={boxRef}
      css={css`
        position: relative;
        width: ${boxWidth};
      `}
    >
      <button
        type="button"
        role="combobox"
        aria-label="템플릿"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-disabled={locked || undefined}
        title={locked ? lockReason : undefined}
        tabIndex={tabIndex}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
          width: ${boxWidth};
          height: ${isMobile ? 48 : 40}px;
          padding: 0 14px;
          border: 1px solid ${open ? 'var(--color_06)' : 'var(--color_03)'};
          border-radius: 10px;
          background: ${locked ? 'var(--background_color_01)' : 'var(--background_color_02)'};
          font-family: inherit;
          font-size: var(--font_size_14);
          font-weight: var(--font_weight_bold);
          color: ${locked ? 'var(--color_04)' : 'var(--color_06)'};
          text-align: left;
          cursor: ${locked ? 'not-allowed' : 'pointer'};
          /* 키보드 초점만 바깥 2px 간격 선으로: 열림(#333 테두리)과 구별 */
          &:focus {
            outline: none;
          }
          &:focus-visible {
            outline: 2px solid var(--color_06);
            outline-offset: 2px;
          }
        `}
      >
        {isMobile && (
          <span
            css={css`
              flex: none;
              font-weight: var(--font_weight_regular);
              color: var(--color_05);
            `}
          >
            템플릿
          </span>
        )}
        <span
          css={[
            ellipsisCss,
            css`
              flex: 1;
            `,
          ]}
        >
          {selected?.templateName}
        </span>
        {locked ? (
          <Lock size={14} aria-hidden="true" />
        ) : open ? (
          <ChevronUp size={14} color="var(--color_05)" aria-hidden="true" />
        ) : (
          <ChevronDown size={14} color="var(--color_05)" aria-hidden="true" />
        )}
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="템플릿"
          css={css`
            position: absolute;
            top: calc(100% + 4px);
            left: 0;
            z-index: 30;
            box-sizing: border-box;
            width: ${boxWidth};
            max-height: 300px; /* 8줄. 더 많으면 목록 안에서 넘긴다 */
            overflow-y: auto;
            margin: 0;
            padding: 4px;
            list-style: none;
            border: var(--border_default);
            border-radius: 10px;
            background: var(--background_color_02);
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          `}
        >
          {options.map((o, i) => (
            <li
              key={o.templateId}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === selectedIndex}
              // 누르는 동안 상자 초점을 지켜 키보드 이동이 이어지게 한다
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              title={o.templateName}
              onClick={() => pick(i)}
              css={css`
                display: flex;
                align-items: center;
                gap: 8px;
                height: ${isMobile ? 48 : 36}px;
                padding: 0 10px;
                border-radius: 6px;
                font-size: var(--font_size_14);
                font-weight: ${i === selectedIndex
                  ? 'var(--font_weight_bold)'
                  : 'var(--font_weight_regular)'};
                color: var(--color_06);
                background: ${i === active ? 'var(--color_02)' : 'transparent'};
                cursor: pointer;
              `}
            >
              <span
                css={[
                  ellipsisCss,
                  css`
                    flex: 1;
                  `,
                ]}
              >
                {o.templateName}
              </span>
              {i === selectedIndex && <Check size={14} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TemplateSelect;
