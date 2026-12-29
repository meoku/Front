// 코너 스티커 창 (메뉴 등록, 캔버스 6-1과 같음). StickerForm은 휴대폰의 아래 창에서도 쓴다
import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { useEffect, useId, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { NAME_MAX } from '../../utils/template';
import { overText } from '../common/LimitText';
import { ERROR } from './adminStyles';
import CornerPopover from './CornerPopover';

const STICKER_SHAPES = ['원형', '별', '리본', '라운드'];
// 휴대폰은 누르는 곳 48, 적는 칸 글자 16 (아이폰 확대 막기)
const TOUCH = isMobile ? 48 : null;

const Pill = styled.button<{ selected?: boolean }>`
  height: ${TOUCH ?? 28}px;
  min-width: ${TOUCH ? `${TOUCH}px` : 'auto'};
  padding: 0 10px;
  border: 1px solid ${(p) => (p.selected ? 'var(--color_06)' : 'var(--color_03)')};
  border-radius: ${(TOUCH ?? 28) / 2}px;
  background: ${(p) => (p.selected ? 'var(--color_06)' : 'var(--background_color_02)')};
  color: ${(p) => (p.selected ? '#fff' : 'var(--color_06)')};
  font-size: 12px;
  font-weight: ${(p) => (p.selected ? 700 : 400)};
  cursor: pointer;
`;

interface StickerFormProps {
  /** 붙이는 날. 그 달의 특식을 고를 수 있다 */
  menuDate: string;
  value: string | null;
  onApply: (value: string | null) => void;
}

/** 모양, 문구, [스티커 빼기]·[적용]. 창의 틀은 부르는 쪽이 둔다 */
export const StickerForm = ({ menuDate, value, onApply }: StickerFormProps) => {
  const presets = [`${Number(menuDate.slice(5, 7))}월 특식`, 'NEW', '인기'];
  const [draft, setDraft] = useState(value ?? '');
  const noteId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // 휴대폰은 [직접 입력]이나 칸을 누를 때만 키보드가 올라온다
  useEffect(() => {
    if (!isMobile) inputRef.current?.focus({ preventScroll: true });
  }, []);

  const over = overText(draft.trim(), NAME_MAX);
  const isPreset = presets.includes(draft);
  return (
    <>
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
        {presets.map((text) => (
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
            inputRef.current?.focus({ preventScroll: isMobile });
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
          height: ${TOUCH ?? 32}px;
          padding: 0 10px;
          border: 1px solid ${over ? ERROR : 'var(--color_03)'};
          border-radius: 8px;
          &:focus-within {
            border-color: ${over ? ERROR : 'var(--color_06)'};
          }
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
            outline: none;
            background: none;
            font-family: inherit;
            font-size: ${isMobile ? 16 : 13}px;
            color: var(--color_06);
          `}
        />
        {!over && (
          <span
            css={css`
              font-size: 11px;
              color: var(--color_05);
            `}
          >
            {draft.trim().length}/{NAME_MAX}
          </span>
        )}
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
            height: ${TOUCH ?? 36}px;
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
            height: ${TOUCH ?? 36}px;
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
    </>
  );
};

interface StickerPopoverProps extends StickerFormProps {
  title: string;
  onClose: () => void;
}

/** 스티커 글자를 고르거나 적는다. 바깥을 누르거나 Esc로 닫힌다 */
const StickerPopover = ({ menuDate, value, title, onApply, onClose }: StickerPopoverProps) => (
  <CornerPopover
    heading="스티커"
    label="스티커 설정"
    title={title}
    chip="[data-sticker-chip]"
    onClose={onClose}
  >
    <StickerForm menuDate={menuDate} value={value} onApply={onApply} />
  </CornerPopover>
);

export default StickerPopover;
