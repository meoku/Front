// 코너 적기 (SCR-MENU-0015). 코너 하나를 메뉴마다 칸 하나로 적고 [다음 코너]로 넘어간다.
// 넘어가도 화면과 키보드가 그대로인 것이 이 화면의 목적이다 (03-tech-spec.md 3.6절)
import { css } from '@emotion/react';
import { Plus, X } from 'lucide-react';
import {
  FC,
  FormEvent,
  MouseEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import type { MenuInput } from '../../../hooks/useMenuInput';
import { usePopupBack } from '../../../hooks/usePopupBack';
import { useVisualViewport } from '../../../hooks/useVisualViewport';
import { dayLabelOf, InputCorner, InputDay, patchDetail } from '../../../utils/menuWeek';
import {
  addLine,
  cornerOrder,
  DraftMeal,
  MAX_LINES,
  MENU_NAME_MAX,
  removeLine,
  setLine,
} from '../../../utils/template';
import { overText } from '../../common/LimitText';
import { ERROR, stickerOnCss } from '../adminStyles';
import Toast from '../Toast';
import { bottomBarCss } from './mobileStyles';
import PhotoFailed from './PhotoFailed';
import PhotoSlot from './PhotoSlot';
import StickerSheet from './StickerSheet';

export interface CornerEditorProps {
  input: MenuInput;
  menuDate: string;
  cornerIndex: number;
  onMove: (cornerIndex: number) => void;
  onClose: () => void;
}

/** 이보다 낮으면 머리와 아래 줄의 여백을 줄인다 */
const SMALL_HEIGHT = 460;
/** 이보다 낮으면(작은 아이폰의 사파리) 코너 줄도 한 줄로 줄인다 */
const TINY_HEIGHT = 354;
/** 같은 자리에 다음 메뉴나 다른 버튼이 오므로, 이 안에 다시 누른 것은 무시한다 */
const DOUBLE_PRESS_MS = 300;
/** 주소창이 접히는 것과 달리 이만큼 가려지면 키보드가 올라온 것이다 */
const KEYBOARD_MIN = 150;

/** 하루 화면과 같은 차례(식사 차례, 그 안은 놓은 차례)의 코너들 */
const dayCorners = (day: InputDay, meals: DraftMeal[]) =>
  meals.flatMap(({ id, name }) =>
    cornerOrder(day.corners, id).map(({ index }) => ({ index, mealName: name })),
  );

/** 바로 적을 칸: 첫 빈 칸, 없으면 첫 칸 */
const startLine = (lines: string[]) =>
  Math.max(
    0,
    lines.findIndex((line) => !line.trim()),
  );

/** 누르는 동안 적는 칸의 초점을 빼앗지 않는다. 빼앗으면 키보드가 닫힌다 */
const keepKeyboard = (e: MouseEvent) => e.preventDefault();

const headerCss = css`
  flex: none;
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) 72px;
  align-items: center;
  box-sizing: border-box;
  padding: 0 4px;
  border-bottom: var(--border_default);
  & > span {
    padding-left: 12px;
    font-size: var(--font_size_14);
    font-variant-numeric: tabular-nums;
    color: var(--color_05);
  }
  & > h1 {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 24px;
    font-size: var(--font_size_16);
    font-weight: var(--font_weight_bold);
    text-align: center;
    color: #000;
  }
  & > button {
    justify-self: end;
    min-width: 48px;
    height: 48px;
    padding: 0 12px;
    border: 0;
    background: none;
    font-family: inherit;
    font-size: var(--font_size_16);
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
    cursor: pointer;
  }
`;

const cornerCss = css`
  flex: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 96px;
  column-gap: 12px;
  align-items: start;
  box-sizing: border-box;
  height: 84px;
  padding: 8px 16px 0;
  & > div {
    min-width: 0;
  }
  & > div > p {
    display: flex;
    align-items: baseline;
    gap: 8px;
    height: 28px;
    line-height: 28px;
  }
  & > div > p > b {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--font_size_20);
    font-weight: var(--font_weight_bold);
    color: #000;
  }
  & > div > p > span {
    flex: none;
    font-size: var(--font_size_14);
    color: var(--color_05);
  }
`;

/** 이름과 스티커를 한 줄에. 작은 사진 칸과 × 사이는 그대로 16 */
const tinyCornerCss = css`
  grid-template-columns: minmax(0, 1fr) 64px;
  height: 56px;
  padding-top: 4px;
  & > div {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 48px;
  }
  & > div > p {
    min-width: 0;
  }
  & > div > button {
    flex: none;
    max-width: 45%;
  }
`;

const stickerCss = css`
  display: flex;
  align-items: center;
  min-width: 48px;
  max-width: 100%;
  height: 48px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  cursor: pointer;
  & > span {
    box-sizing: border-box;
    max-width: 100%;
    height: 32px;
    padding: 0 10px;
    overflow: hidden;
    border: 1px solid var(--color_03);
    border-radius: 8px;
    background: var(--background_color_02);
    font-size: 13px;
    font-weight: var(--font_weight_bold);
    line-height: 30px;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--color_06);
  }
`;

const listCss = css`
  flex: 1;
  min-height: 0;
  margin-top: 11px;
  padding: 0 16px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* 위로 넘긴 것이 있을 때만 보이는 선. 자리는 늘 있다 */
  border-top: 1px solid transparent;
`;

const rowCss = css`
  position: relative;
  display: flex;
  height: 48px;
  /* 보이는 칸은 누르는 곳보다 위아래 3씩 작다 */
  &::before {
    content: '';
    position: absolute;
    inset: 3px 0;
    border-radius: 8px;
    background: var(--background_color_01);
  }
  &:focus-within::before {
    outline: 1px solid var(--color_06);
    outline-offset: -1px;
  }
  &[data-over]::before {
    outline: 1px solid ${ERROR};
    outline-offset: -1px;
  }
  /* 키보드로 옮길 때만 굵게 (index.css 와 같다) */
  html[data-keyboard] &:focus-within::before {
    outline-width: 2px;
    outline-offset: -2px;
  }
  & > input {
    position: relative;
    flex: 1;
    box-sizing: border-box;
    min-width: 0;
    height: 48px;
    padding: 0 0 0 12px;
    border: 0;
    outline: none;
    background: none;
    font-family: inherit;
    /* 16보다 작으면 아이폰이 화면을 확대한다 */
    font-size: 16px;
    color: #000;
    &::placeholder {
      color: var(--color_05);
      opacity: 1;
    }
  }
  & > button {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color_05);
    cursor: pointer;
  }
  & > button[aria-disabled='true'] {
    color: var(--color_03);
    cursor: not-allowed;
  }
`;

const addCss = css`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 48px;
  padding: 0 0 0 12px;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
  cursor: pointer;
  &[aria-disabled='true'] {
    color: var(--color_03);
    cursor: not-allowed;
  }
`;

const nextCss = css`
  && {
    border-color: var(--color_06);
    background: var(--color_06);
    color: var(--background_color_02);
  }
`;

/** 눈에 보이지 않지만 초점을 받을 수 있다 */
const unseenCss = css`
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  opacity: 0;
  font-size: 16px;
  pointer-events: none;
`;

const Editor = ({
  input,
  menuDate,
  cornerIndex,
  onMove,
  onClose,
  corner,
  day,
}: CornerEditorProps & { corner: InputCorner; day: InputDay }) => {
  const { updateCorner, notice, closeNotice } = input;
  const { height, offsetTop, covered } = useVisualViewport();
  const [stickerOpen, setStickerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** 칸을 바꾸는 사이 초점을 맡아 두는 숨은 칸 */
  const holderRef = useRef<HTMLInputElement>(null);
  /** 이 칸에 초점이 온 뒤로 키보드가 올라온 적이 있다 */
  const keyboardSeen = useRef(false);
  /** 마지막으로 받아들인 누름. 이 화면을 연 누름도 두 번째가 여기에 닿지 않게 센다 */
  const pressedAt = useRef(performance.now());
  const noteId = useId();

  // 초점을 옮기며 끝맺은 글자까지 든 지금 코너. 누른 때의 값으로 고치면 그 글자가 지워진다
  const latest = useRef(corner);
  latest.current = corner;

  const { lines } = corner;
  const order = dayCorners(day, input.week.meals);
  const at = order.findIndex(({ index }) => index === cornerIndex);
  const previous = order[at - 1];
  const next = order[at + 1];
  const name = corner.cornerName.trim() || '코너';
  const sticker = corner.detail?.dailyMenuCategory?.trim();
  // 한 번 줄이면 닫을 때까지 그대로 둔다. 키보드의 추천 단어 줄이 켜졌다 꺼질 때마다 목록이 움직이지 않게 한다
  const lowest = useRef(height);
  lowest.current = Math.min(lowest.current, height);
  const small = lowest.current < SMALL_HEIGHT;
  const tiny = lowest.current < TINY_HEIGHT;

  const lineInputs = () => [...(listRef.current?.querySelectorAll('input') ?? [])];
  const focusedLine = () => lineInputs().findIndex((line) => line === document.activeElement);

  /** 칸이 가려졌으면 목록만 넘겨 통째로 보인다 */
  const reveal = (index: number) => {
    const list = listRef.current;
    const row = lineInputs()[index]?.closest('li');
    if (!list || !row) return;
    const box = list.getBoundingClientRect();
    const { top, bottom } = row.getBoundingClientRect();
    if (top < box.top) list.scrollTop -= box.top - top;
    else if (bottom > box.bottom) list.scrollTop += bottom - box.bottom;
  };

  const focusLine = (index: number) => {
    const line = lineInputs()[index];
    line?.focus({ preventScroll: true });
    line?.setSelectionRange(line.value.length, line.value.length);
  };

  /**
   * 키보드가 닫혀 있거나 목록 끝에 걸린 칸을 누르면 아이폰은 칸이 가운데에 오게 화면을 밀고, 아래에서 되돌리며 튄다.
   * 밀지 않게 직접 초점을 준다. 나머지는 누른 자리에 커서가 놓이게 브라우저에 맡긴다
   */
  const onLineMouseDown = (e: MouseEvent<HTMLInputElement>, index: number) => {
    if (document.activeElement === e.currentTarget) return;
    const listEnd = listRef.current?.getBoundingClientRect().bottom ?? 0;
    if (covered >= KEYBOARD_MIN && e.currentTarget.getBoundingClientRect().bottom <= listEnd)
      return;
    e.preventDefault();
    focusLine(index);
  };

  /**
   * 내용을 바꾸고 갈 칸에 초점을 둔다. 한 번 누르는 동안 초점이 적는 칸 밖으로 나가지 않아 키보드가 닫히지 않는다.
   * 키보드가 닫혀 있었으면 다시 올리지 않는다
   */
  const change = (edit: () => void, target: () => number, openKeyboard = false) => {
    const active = document.activeElement;
    // 안드로이드는 키보드를 내려도 초점이 칸에 남는다
    const dismissed = keyboardSeen.current && covered < KEYBOARD_MIN;
    const typing = focusedLine() >= 0 && !dismissed;
    if (typing) holderRef.current?.focus({ preventScroll: true });
    else if (active instanceof HTMLInputElement) active.blur();
    // 조합하던 글자가 앞 내용에 들어간 뒤에 바꾼다
    flushSync(() => {});
    flushSync(edit);
    if (typing || openKeyboard) focusLine(target());
    else reveal(target());
  };

  const isRepeat = () => {
    const now = performance.now();
    if (now - pressedAt.current < DOUBLE_PRESS_MS) return true;
    pressedAt.current = now;
    return false;
  };

  const move = (to?: { index: number }) => {
    if (!to || isRepeat()) return;
    change(
      () => onMove(to.index),
      () => startLine(latest.current.lines),
    );
  };

  const add = () => {
    if (latest.current.lines.length >= MAX_LINES) return;
    change(
      () => updateCorner(menuDate, cornerIndex, addLine(latest.current)),
      () => latest.current.lines.length - 1,
      true,
    );
  };

  const remove = (index: number) => {
    if (latest.current.lines.length <= 1 || isRepeat()) return;
    change(
      () => updateCorner(menuDate, cornerIndex, removeLine(latest.current, index)),
      () => Math.min(index, latest.current.lines.length - 1),
    );
  };

  // 키보드의 다음 키. 한글 조합을 끝내는 Enter 는 submit 을 내지 않아 한 번에 한 칸만 간다
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const index = focusedLine();
    if (index < 0) return;
    if (index < lines.length - 1) focusLine(index + 1);
    else if (lines[index].trim()) add();
  };

  usePopupBack(onClose);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const root = document.documentElement;
    const { scrollY } = window;
    const { overflow } = root.style;
    root.style.overflow = 'hidden';
    // 모달 dialog 라 뒤 화면은 저절로 누르거나 읽을 수 없다
    dialog?.showModal();
    focusLine(startLine(latest.current.lines));
    return () => {
      dialog?.close();
      root.style.overflow = overflow;
      window.scrollTo(0, scrollY);
    };
  }, []);

  useLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [cornerIndex]);

  // 사진 실패 안내가 목록 맨 위에 끼어들면 적던 칸이 밀린다
  const photoState = input.photos.stateOf(corner).state;
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // 넘길 것이 없는 목록을 끌면 아이폰은 화면 전체를 끈다
    list.style.touchAction =
      list.scrollHeight > list.clientHeight ? 'pan-y pinch-zoom' : 'pinch-zoom';
    reveal(focusedLine());
  }, [height, lines, photoState]);

  // 아이폰이 적는 칸을 보이려고 화면을 밀었으면 되돌린다
  useEffect(() => {
    if (offsetTop > 0) window.scrollTo(0, 0);
  }, [offsetTop]);

  useEffect(() => {
    if (covered >= KEYBOARD_MIN) keyboardSeen.current = true;
  }, [covered]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${name} 메뉴 적기`}
      // React 는 안에서 연 창의 cancel 도 여기로 올려 보낸다
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      style={{ top: offsetTop, height }}
      css={css`
        position: fixed;
        right: auto;
        bottom: auto;
        left: 0;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        width: 100%;
        max-width: none;
        max-height: none;
        margin: 0;
        padding: 0;
        overflow: hidden;
        border: 0;
        outline: none;
        background: var(--background_color_02);
        line-height: normal;
        color: var(--color_06);
        touch-action: pinch-zoom;
        /* 키보드가 오르내리는 사이 뒤 화면이 비치지 않게 한다 */
        &::backdrop {
          background: #fff;
        }
        button:focus-visible {
          outline: 2px solid var(--color_06);
          outline-offset: 2px;
        }
      `}
    >
      <input
        ref={holderRef}
        tabIndex={-1}
        aria-hidden
        autoComplete="off"
        enterKeyHint="next"
        css={unseenCss}
      />
      <header css={headerCss} style={{ height: small ? 49 : 56 }}>
        <span role="img" aria-label={`${order.length}개 코너 중 ${at + 1}번째`}>
          {at + 1}/{order.length}
        </span>
        <h1>
          {dayLabelOf(menuDate)[0][0]} {Number(menuDate.slice(5, 7))}/
          {Number(menuDate.slice(8, 10))} {order[at]?.mealName}
        </h1>
        {next && (
          <button type="button" onClick={onClose}>
            완료
          </button>
        )}
      </header>
      <div css={[cornerCss, tiny && tinyCornerCss]}>
        <div>
          <p>
            <b aria-live="polite">{name}</b>
            <span>{corner.mainMealYn === 'Y' ? '메인' : '사이드'}</span>
          </p>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`${name} 스티커${sticker ? ` ${sticker}` : ''}`}
            // 초점을 적던 칸에 둔다. 창을 닫으면 브라우저가 그 칸으로 돌려준다
            onMouseDown={keepKeyboard}
            onClick={() => setStickerOpen(true)}
            css={[
              stickerCss,
              sticker &&
                css`
                  & > span {
                    ${stickerOnCss}
                  }
                `,
            ]}
          >
            <span>{sticker || '스티커'}</span>
          </button>
        </div>
        <PhotoSlot input={input} menuDate={menuDate} cornerIndex={cornerIndex} small={tiny} />
      </div>
      <div
        ref={listRef}
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}
        css={listCss}
        style={{ borderTopColor: scrolled ? 'var(--color_02)' : undefined }}
      >
        <PhotoFailed
          input={input}
          menuDate={menuDate}
          cornerIndex={cornerIndex}
          css={css`
            margin: 4px 0 16px;
          `}
        />
        <form onSubmit={onSubmit}>
          <ul>
            {lines.map((line, index) => {
              const over = overText(line.trim(), MENU_NAME_MAX);
              return (
                <li key={index}>
                  <div css={rowCss} data-over={over && ''}>
                    <input
                      type="text"
                      autoComplete="off"
                      enterKeyHint="next"
                      aria-label={`${name} 메뉴 ${index + 1}`}
                      placeholder={`메뉴 ${index + 1}`}
                      aria-invalid={Boolean(over)}
                      aria-describedby={`${noteId}-${index}`}
                      value={line}
                      onChange={(e) =>
                        updateCorner(
                          menuDate,
                          cornerIndex,
                          setLine(latest.current, index, e.target.value),
                        )
                      }
                      onMouseDown={(e) => onLineMouseDown(e, index)}
                      onFocus={(e) => {
                        if (!(e.relatedTarget instanceof HTMLInputElement))
                          keyboardSeen.current = false;
                        reveal(index);
                      }}
                    />
                    <button
                      type="button"
                      aria-label={`${name} 메뉴 ${index + 1} 삭제`}
                      aria-disabled={lines.length <= 1}
                      onMouseDown={keepKeyboard}
                      onClick={() => remove(index)}
                    >
                      <X size={18} aria-hidden />
                    </button>
                  </div>
                  <p
                    id={`${noteId}-${index}`}
                    aria-live="polite"
                    css={css`
                      padding: 0 12px;
                      font-size: 13px;
                      line-height: 18px;
                      word-break: keep-all;
                      color: ${ERROR};
                    `}
                  >
                    {over}
                  </p>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            aria-disabled={lines.length >= MAX_LINES}
            onMouseDown={keepKeyboard}
            onClick={add}
            css={addCss}
          >
            <Plus size={16} aria-hidden />
            메뉴 추가
          </button>
          {/* 칸이 여럿인 form 은 submit 버튼이 있어야 Enter 로 submit 이 난다 */}
          <button type="submit" tabIndex={-1} aria-hidden css={unseenCss} />
        </form>
      </div>
      <div
        data-bottom-bar
        css={[
          bottomBarCss,
          css`
            position: static;
            flex: none;
          `,
        ]}
        style={{ padding: `${small ? 8 : 12}px 16px` }}
      >
        <button
          type="button"
          aria-disabled={!previous}
          onMouseDown={keepKeyboard}
          onClick={() => move(previous)}
        >
          이전 코너
        </button>
        <button
          type="button"
          onMouseDown={keepKeyboard}
          onClick={() => {
            if (next) move(next);
            else if (!isRepeat()) onClose();
          }}
          css={nextCss}
        >
          {next ? '다음 코너' : '완료'}
        </button>
      </div>
      {/* 뒤 화면의 알림은 이 화면에 가린다. 여기서 생기는 것은 여기에 띄운다 */}
      {notice && !notice.persist && (
        <Toast key={notice.id} done={notice.done} onClose={closeNotice}>
          {notice.text}
        </Toast>
      )}
      {stickerOpen && (
        <StickerSheet
          menuDate={menuDate}
          cornerName={name}
          value={corner.detail?.dailyMenuCategory ?? null}
          onApply={(dailyMenuCategory) => {
            updateCorner(menuDate, cornerIndex, patchDetail(latest.current, { dailyMenuCategory }));
            setStickerOpen(false);
          }}
          onClose={() => setStickerOpen(false)}
        />
      )}
    </dialog>
  );
};

const CornerEditor: FC<CornerEditorProps> = (props) => {
  const day = props.input.week.days.find(({ menuDate }) => menuDate === props.menuDate);
  const corner = day?.corners[props.cornerIndex];
  return day && corner ? <Editor {...props} day={day} corner={corner} /> : null;
};

export default CornerEditor;
