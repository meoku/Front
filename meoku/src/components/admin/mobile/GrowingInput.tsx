// 휴대폰에서 글이 길면 늘어나는 한 줄 칸. textarea 와 쓰는 법이 같고, multiline 이 아니면 줄바꿈이 값에 들어가지 않는다
import { css } from '@emotion/react';
import { TextareaHTMLAttributes, useEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

interface GrowingInputProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  multiline?: boolean;
}

/** 시안(390)보다 좁은 폭. 이름이 한 줄에 들어가게 여백을 줄인다 */
export const NARROW = '@media (max-width: 374px)';

const fit = (el: HTMLTextAreaElement) => {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
};

/** 줄을 더한 뒤 새 칸으로. 아이폰은 누른 그 자리에서 초점을 줘야 키보드가 열려 바로 그린다 */
export const addAndFocus = (add: () => void, key: string) => {
  flushSync(add);
  document.querySelector<HTMLElement>(`[data-guide-field="${key}"]`)?.focus();
};

const GrowingInput = ({ multiline, value, onChange, onKeyDown, ...props }: GrowingInputProps) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => fit(ref.current as HTMLTextAreaElement), [value]);

  useEffect(() => {
    const el = ref.current as HTMLTextAreaElement;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit(el);
    });
    observer.observe(el);
    // 글꼴이 늦게 오면 줄 수가 달라진다
    document.fonts.ready.then(() => el.isConnected && fit(el));
    // Enter 가 keydown 으로 오지 않는 키보드(안드로이드)도 막는다
    const block = (e: InputEvent) => {
      if (!multiline && (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph'))
        e.preventDefault();
    };
    el.addEventListener('beforeinput', block);
    return () => {
      observer.disconnect();
      el.removeEventListener('beforeinput', block);
    };
  }, [multiline]);

  return (
    <textarea
      {...props}
      ref={ref}
      rows={multiline ? 3 : 1}
      value={value}
      onKeyDown={(e) => {
        // 한글 조합 중의 Enter 는 건드리지 않는다 (글자가 사라지거나 두 번 들어간다)
        if (!multiline && e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault();
        onKeyDown?.(e);
      }}
      onChange={(e) => {
        const el = e.target;
        if (!multiline && /[\r\n]/.test(el.value)) {
          const { selectionStart, selectionEnd } = el;
          el.value = el.value.replace(/[\r\n]/g, ' ');
          el.setSelectionRange(selectionStart, selectionEnd);
        }
        onChange?.(e);
      }}
      css={css`
        && {
          height: auto;
          min-height: ${multiline ? 92 : 48}px;
          padding: 11px 14px;
          overflow: hidden;
          font-size: var(--font_size_16);
          line-height: 24px;
          resize: none;
          word-break: keep-all;
          overflow-wrap: anywhere;
          /* 초점이 옮겨 갈 때 위의 탭 줄(48)과 맨 아래 고정 줄에 가려지지 않게 */
          scroll-margin-top: 60px;
          scroll-margin-bottom: 120px;

          ${NARROW} {
            padding: 11px ${multiline ? 14 : 6}px;
          }
        }
      `}
    />
  );
};

export default GrowingInput;
