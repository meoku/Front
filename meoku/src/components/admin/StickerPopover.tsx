// 코너 스티커 창 (메뉴 등록, 캔버스 6-1과 같음)
import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { useEffect, useId, useRef, useState } from 'react';
import { NAME_MAX } from '../../utils/template';
import { overText } from '../common/LimitText';
import { ERROR } from './adminStyles';

const STICKER_PRESETS = ['12월 특식', 'NEW', '인기'];
const STICKER_SHAPES = ['원형', '별', '리본', '라운드'];

const Pill = styled.button<{ selected?: boolean }>`
  height: 28px;
  padding: 0 10px;
  border: 1px solid ${(p) => (p.selected ? 'var(--color_06)' : 'var(--color_03)')};
  border-radius: 14px;
  background: ${(p) => (p.selected ? 'var(--color_06)' : 'var(--background_color_02)')};
  color: ${(p) => (p.selected ? '#fff' : 'var(--color_06)')};
  font-size: 12px;
  font-weight: ${(p) => (p.selected ? 700 : 400)};
  cursor: pointer;
`;

interface StickerPopoverProps {
  value: string | null;
  title: string;
  onApply: (value: string | null) => void;
  onClose: () => void;
}
/** 스티커 글자를 고르거나 적는다. 바깥을 누르거나 Esc로 닫힌다 */
const StickerPopover = ({ value, title, onApply, onClose }: StickerPopoverProps) => {
  const [draft, setDraft] = useState(value ?? '');
  const noteId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element;
      // 칩 자체 클릭은 칩의 토글이 처리한다
      if (target.closest('[data-sticker-chip]')) return;
      if (ref.current && !ref.current.contains(target)) onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [onClose]);

  const over = overText(draft.trim(), NAME_MAX);
  const isPreset = STICKER_PRESETS.includes(draft);
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="스티커 설정"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      css={css`
        position: absolute;
        right: -12px;
        top: calc(100% - 4px);
        z-index: 5;
        box-sizing: border-box;
        width: 300px;
        padding: 14px 16px 16px;
        background: var(--background_color_02);
        border: 1px solid var(--color_03);
        border-radius: 15px;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
        text-align: left;
      `}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
        `}
      >
        <b
          css={css`
            font-size: 15px;
            color: var(--color_06);
          `}
        >
          스티커
        </b>
        <span
          css={css`
            flex: 1;
            font-size: 12px;
            color: var(--color_05);
          `}
        >
          {title}
        </span>
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          css={css`
            display: flex;
            width: 28px;
            height: 28px;
            align-items: center;
            justify-content: center;
            padding: 0;
            border: none;
            background: none;
            cursor: pointer;
          `}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <path
              d="M6 6 L14 14 M14 6 L6 14"
              stroke="#333333"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <p
        css={css`
          margin: 14px 0 6px;
          font-size: 12px;
          font-weight: 700;
          color: var(--color_06);
        `}
      >
        모양
      </p>
      <div
        css={css`
          display: flex;
          gap: 6px;
        `}
      >
        {STICKER_SHAPES.map((shape) => (
          <button
            key={shape}
            type="button"
            disabled
            css={css`
              flex: 1;
              height: 36px;
              border: 1px dashed var(--color_03);
              border-radius: 10px;
              background: var(--background_color_01);
              color: var(--color_05);
              font-size: 11px;
              cursor: not-allowed;
            `}
          >
            {shape}
          </button>
        ))}
      </div>
      <p
        css={css`
          margin: 14px 0 6px;
          font-size: 12px;
          font-weight: 700;
          color: var(--color_06);
        `}
      >
        문구
      </p>
      <div
        css={css`
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        `}
      >
        {STICKER_PRESETS.map((text) => (
          <Pill
            key={text}
            type="button"
            selected={draft === text}
            aria-pressed={draft === text}
            onClick={() => setDraft(text)}
          >
            {text}
          </Pill>
        ))}
        <Pill
          type="button"
          selected={!isPreset}
          aria-pressed={!isPreset}
          onClick={() => {
            if (isPreset) setDraft('');
            inputRef.current?.focus();
          }}
        >
          직접 입력
        </Pill>
      </div>
      <label
        css={css`
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
          height: 32px;
          padding: 0 10px;
          border: 1px solid ${over ? ERROR : 'var(--color_03)'};
          border-radius: 8px;
        `}
      >
        <input
          ref={inputRef}
          type="text"
          aria-label="스티커 문구"
          placeholder="스티커 문구"
          aria-invalid={Boolean(over)}
          aria-describedby={noteId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          css={css`
            flex: 1;
            min-width: 0;
            border: none;
            background: none;
            font-family: inherit;
            font-size: 13px;
            color: var(--color_06);
          `}
        />
        <span
          css={css`
            font-size: 11px;
            color: ${over ? ERROR : 'var(--color_05)'};
          `}
        >
          {draft.trim().length}/{NAME_MAX}
        </span>
      </label>
      {/* 아래 여백 안에 들어가 창 크기가 그대로다 */}
      <p
        id={noteId}
        aria-live="polite"
        css={css`
          height: 18px;
          margin: 2px 0 -6px;
          font-size: 12px;
          line-height: 18px;
          color: ${ERROR};
        `}
      >
        {over}
      </p>
      <div
        css={css`
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 14px;
        `}
      >
        <button
          type="button"
          onClick={() => onApply(null)}
          css={css`
            height: 36px;
            padding: 0 12px;
            border: 1px solid var(--color_03);
            border-radius: 8px;
            background: var(--background_color_02);
            font-family: inherit;
            font-size: 13px;
            font-weight: 700;
            color: var(--color_06);
            cursor: pointer;
          `}
        >
          스티커 빼기
        </button>
        <button
          type="button"
          aria-disabled={Boolean(over)}
          onClick={() => !over && onApply(draft.trim() || null)}
          css={css`
            &[aria-disabled='true'] {
              background: var(--color_02);
              color: var(--color_05);
              cursor: default;
            }
            height: 36px;
            padding: 0 20px;
            border: none;
            border-radius: 8px;
            background: var(--color_06);
            color: #fff;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
          `}
        >
          적용
        </button>
      </div>
    </div>
  );
};

export default StickerPopover;
