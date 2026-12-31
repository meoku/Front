// 템플릿과 메뉴 등록이 같이 쓰는 날 카드 (캔버스 7-2 모양, design-spec.md 4절)
// 식사 띠 · 코너 상자 · 메뉴 줄을 카드 안에서 바로 고친다. 고치기 창은 없다
import { css } from '@emotion/react';
import { GripVertical, Plus, Trash2, X } from 'lucide-react';
import {
  DragEvent,
  Fragment,
  KeyboardEvent,
  ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  addLine,
  cornerOrder,
  defaultLines,
  DraftCorner,
  DraftMeal,
  MAX_LINES,
  MENU_NAME_MAX,
  moveItem,
  NAME_MAX,
  removeLine,
  setLine,
  TemplateError,
} from '../../utils/template';
import AdminButton from './AdminButton';
import { objectJosa } from '../../utils/josa';
import { overText } from '../common/LimitText';
import { ConfirmBubble } from './CornerControls';
import { ERROR } from './adminStyles';

const isLong = (value: string, max: number) => value.trim().length > max;

/** 이름이 길 때만 칸 아래에 보인다. 카드가 좁아 두 줄로 접힌다 */
const LongNote = ({ id, value, max }: { id: string; value: string; max: number }) => {
  const text = overText(value.trim(), max);
  return text ? (
    <p
      id={id}
      aria-live="polite"
      css={css`
        margin-top: 4px;
        font-size: var(--font_size_12);
        line-height: 1.4;
        word-break: keep-all;
        color: ${ERROR};
      `}
    >
      {text}
    </p>
  ) : null;
};

const iconButtonCss = css`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 0;
  border: var(--border_default);
  border-radius: 6px;
  background: var(--background_color_02);
  color: var(--color_05);
  cursor: pointer;
  &:disabled {
    color: var(--color_03);
    cursor: not-allowed;
  }
`;

/** 휴지통. 못 누를 때는 흐린 회색 그대로 */
export const trashButtonCss = css`
  ${iconButtonCss};
  &:not(:disabled) {
    color: ${ERROR};
  }
`;

const dashedCss = css`
  width: 100%;
  height: 36px;
  border: 1px dashed var(--color_03);
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  color: var(--color_05);
  cursor: pointer;
`;

const handleCss = (light: boolean) => css`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: none;
  color: ${light ? 'rgba(255, 255, 255, 0.8)' : 'var(--color_04)'};
  cursor: grab;
  &:active {
    cursor: grabbing;
  }
`;

/** 놓을 자리 가로선. 간격 10 안에 겹쳐 그려 아래 내용을 밀지 않는다 (design-spec.md 4절 "끌기 효과") */
const dropLineCss = (side: 'before' | 'after') => css`
  position: absolute;
  z-index: 2;
  right: 0;
  left: 0;
  ${side === 'before' ? 'top: -7px;' : 'bottom: -7px;'}
  height: 4px;
  border-radius: 2px;
  background: var(--color_01);
  pointer-events: none;
`;

/** 식사 삭제 확인 창 (360×139, design-spec.md 4절 "식사 빼기") */
const MealRemoveDialog = ({
  title,
  description,
  onCancel,
  onConfirm,
}: {
  title: string;
  description?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      css={css`
        box-sizing: border-box;
        width: 360px;
        padding: 24px;
        border: var(--border_default);
        border-radius: var(--radius_widget);
        background: var(--background_color_02);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
        &::backdrop {
          background: rgba(17, 17, 17, 0.5);
        }
      `}
    >
      <h2
        id={`${id}-title`}
        css={css`
          font-size: var(--font_size_18);
          font-weight: var(--font_weight_bold);
          line-height: 25px;
          color: var(--color_06);
          word-break: keep-all;
        `}
      >
        {title}
      </h2>
      {description && (
        <p
          css={css`
            margin-top: 6px;
            font-size: var(--font_size_14);
            color: var(--color_05);
          `}
        >
          {description}
        </p>
      )}
      <div
        css={css`
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 20px;
        `}
      >
        <AdminButton type="button" onClick={onCancel}>
          취소
        </AdminButton>
        <AdminButton type="button" danger onClick={onConfirm}>
          삭제
        </AdminButton>
      </div>
    </dialog>
  );
};

type Drag = { kind: 'meal'; index: number } | { kind: 'corner'; index: number };
type Drop = { kind: 'meal' | 'corner'; index: number; side: 'before' | 'after' };

export interface DayCardProps {
  /** template: 메뉴 줄은 회색 글자 "메뉴 N". input: 메뉴 줄이 입력칸 */
  mode: 'template' | 'input';
  /** 카드 이름 (요일). 접근성 이름과 확인 말풍선에 쓴다 */
  label: string;
  /** 카드 머리 안쪽 전체 */
  head: ReactNode;
  meals: DraftMeal[];
  corners: DraftCorner[];
  errors: TemplateError[];
  /** 띠의 이름 입력칸을 바로 열 식사 (새로 더한 식사) */
  editMealId?: number | null;
  onEditMealDone?: () => void;
  onCornersChange: (corners: DraftCorner[]) => void;
  /** 식사 이름·순서는 모든 날이 같이 쓴다 */
  onMealsChange: (meals: DraftMeal[]) => void;
  onAddMeal: () => void;
  /** 식사는 모든 날에서 같이 빠진다 (audit 77) */
  onRemoveMeal: (mealId: number) => void;
  /** 빼려는 식사에 적어 둔 메뉴가 있는가 (메뉴 등록) */
  mealHasText?: (mealId: number) => boolean;
  /** 코너 줄 맨 아래 [코너 삭제] 앞에 붙는 것 (메뉴 등록의 [스티커]·사진) */
  cornerExtra?: (cornerIndex: number) => ReactNode;
  /** 메뉴 줄의 ×. 없으면 바로 뺀다 */
  onRemoveLine?: (cornerIndex: number, lineIndex: number) => void;
  /** 있으면 코너 상자에 파일을 끌어다 놓을 수 있다 (메뉴 등록의 사진) */
  onCornerFiles?: (cornerIndex: number, files: FileList) => void;
  /** 있으면 카드 몸 대신 그린다 (휴일) */
  bodyOverride?: ReactNode;
}

const DayCard = ({
  mode,
  label,
  head,
  meals,
  corners,
  errors,
  editMealId,
  onEditMealDone,
  onCornersChange,
  onMealsChange,
  onAddMeal,
  onRemoveMeal,
  mealHasText,
  cornerExtra,
  onRemoveLine,
  onCornerFiles,
  bodyOverride,
}: DayCardProps) => {
  const input = mode === 'input';
  const noteId = useId();
  const [confirm, setConfirm] = useState<number | null>(null);
  const [removingMeal, setRemovingMeal] = useState<DraftMeal | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [focusCorner, setFocusCorner] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [fileOver, setFileOver] = useState<number | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  // 끄는 동안 카드 밖으로 나가면 선을 지운다. 거기서 놓으면 제자리
  useEffect(() => {
    if (!drag) return;
    const onOver = (e: globalThis.DragEvent) => {
      if (!cardRef.current?.contains(e.target as Node)) setDrop(null);
    };
    document.addEventListener('dragover', onOver);
    return () => document.removeEventListener('dragover', onOver);
  }, [drag]);
  const shown = meals.filter(({ id }) => corners.some(({ mealId }) => mealId === id));

  useEffect(() => {
    if (editMealId !== undefined && editMealId !== null) setEditing(editMealId);
  }, [editMealId]);

  const update = (index: number, patch: Partial<DraftCorner>) =>
    onCornersChange(corners.map((corner, i) => (i === index ? { ...corner, ...patch } : corner)));

  const hasError = (mealId?: number, cornerIndex?: number) =>
    errors.some((e) => e.mealId === mealId && e.cornerIndex === cornerIndex);

  // 코너를 to 번 코너 앞(before)·뒤(after)로 옮긴 결과. 같은 식사 안이면 어디든 놓는다 (audit 77).
  // 자기 자리나 결과가 같은 자리면 null (선도 그리지 않고, 놓아도 그대로)
  const cornerResult = (from: number, to: number, side: 'before' | 'after') => {
    if (from === to || corners[from].mealId !== corners[to].mealId) return null;
    const rest = corners.filter((_, i) => i !== from);
    const target = rest.indexOf(corners[to]);
    const at = side === 'before' ? target : target + 1;
    const next = [...rest.slice(0, at), corners[from], ...rest.slice(at)];
    return next.some((corner, i) => corner !== corners[i]) ? next : null;
  };

  const mealResult = (from: number, to: number, side: 'before' | 'after') => {
    if (from === to) return null;
    const at = side === 'before' ? to : to + 1;
    const next = moveItem(meals, from, at > from ? at - 1 : at);
    return next.some((meal, i) => meal !== meals[i]) ? next : null;
  };

  const placeCorner = (from: number, to: number, side: 'before' | 'after') => {
    const next = cornerResult(from, to, side);
    if (next) onCornersChange(next);
  };

  const endDrag = () => {
    setDrag(null);
    setDrop(null);
  };

  // 끄는 중 놓을 자리를 정한다. 놓을 수 없거나 그대로인 자리면 선을 지운다
  const showDrop = (next: Drop | null) => {
    if (next?.kind !== drop?.kind || next?.index !== drop?.index || next?.side !== drop?.side)
      setDrop(next);
  };

  const overCorner = (e: DragEvent, index: number) => {
    // 식사를 끄는 중이면 식사 묶음이 처리한다
    if (drag?.kind === 'meal') return;
    if (drag?.kind !== 'corner') return;
    e.preventDefault();
    e.stopPropagation();
    const box = e.currentTarget.getBoundingClientRect();
    const side = e.clientY < box.top + box.height / 2 ? 'before' : 'after';
    showDrop(cornerResult(drag.index, index, side) ? { kind: 'corner', index, side } : null);
  };

  // 파일 끌기는 'Files' 가 있다. 코너·식사 순서 끌기와 섞이지 않는다
  const takesFiles = (e: DragEvent) =>
    Boolean(onCornerFiles) && e.dataTransfer.types.includes('Files');

  const overMeal = (e: DragEvent, index: number) => {
    if (drag?.kind !== 'meal') return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const side = e.clientY < box.top + box.height / 2 ? 'before' : 'after';
    showDrop(mealResult(drag.index, index, side) ? { kind: 'meal', index, side } : null);
  };

  // 놓으면 마지막으로 보였던 선의 자리로 간다. 선이 없으면 제자리
  const dropHere = () => {
    if (drag && drop && drag.kind === drop.kind) {
      const next =
        drag.kind === 'corner'
          ? cornerResult(drag.index, drop.index, drop.side)
          : mealResult(drag.index, drop.index, drop.side);
      if (next && drag.kind === 'corner') onCornersChange(next as DraftCorner[]);
      if (next && drag.kind === 'meal') onMealsChange(next as DraftMeal[]);
    }
    endDrag();
  };

  const cornerKeys = (e: KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const group = cornerOrder(corners, corners[index].mealId);
    const at = group.findIndex((item) => item.index === index);
    const target = group[at + (e.key === 'ArrowUp' ? -1 : 1)];
    if (!target) return;
    placeCorner(index, target.index, e.key === 'ArrowUp' ? 'before' : 'after');
    setFocusCorner(target.index);
  };

  const mealKeys = (e: KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const to = index + (e.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= meals.length) return;
    onMealsChange(moveItem(meals, index, to));
  };

  // 새 코너는 그 식사 맨 아래에 메인, 빈 줄 5개 (audit 77)
  const addCorner = (mealId: number) => {
    const group = cornerOrder(corners, mealId);
    const after = group.length > 0 ? group[group.length - 1].index : corners.length - 1;
    const next = [...corners];
    next.splice(after + 1, 0, {
      mealId,
      cornerName: '',
      mainMealYn: 'Y',
      lines: defaultLines('Y'),
    });
    onCornersChange(next);
    setFocusCorner(after + 1);
  };

  return (
    <section
      aria-label={label}
      ref={cardRef}
      css={css`
        position: relative;
        flex: none;
        box-sizing: border-box;
        width: ${mode === 'template' ? '100%' : '252px'};
        border: var(--border_default);
        border-radius: var(--radius_card);
        background: var(--background_color_02);
        box-shadow: var(--shadow_card);
      `}
    >
      <div
        css={css`
          position: relative;
          display: flex;
          align-items: center;
          height: 44px;
          border-radius: var(--radius_card_inner) var(--radius_card_inner) 0 0;
          background: var(--color_02);
          font-size: var(--font_size_16);
          font-weight: var(--font_weight_bold);
        `}
      >
        {head}
      </div>
      {bodyOverride ?? (
        <div
          onDrop={dropHere}
          onDragOver={(e) => drag && e.preventDefault()}
          css={css`
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 14px;
          `}
        >
          {shown.map((meal) => {
            const mealIndex = meals.indexOf(meal);
            const mealLabel = meal.name.trim() || '새 식사';
            const group = cornerOrder(corners, meal.id);
            const draggingMeal = drag?.kind === 'meal' && drag.index === mealIndex;
            return (
              <div
                key={meal.id}
                data-meal={meal.id}
                onDragOver={(e) => overMeal(e, mealIndex)}
                css={css`
                  position: relative;
                  display: flex;
                  flex-direction: column;
                  gap: 10px;
                  opacity: ${draggingMeal ? 0.35 : 1};
                `}
              >
                {drop?.kind === 'meal' && drop.index === mealIndex && (
                  <div aria-hidden="true" css={dropLineCss(drop.side)} />
                )}
                <div
                  css={css`
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    box-sizing: border-box;
                    height: 32px;
                    padding: 0 4px 0 10px;
                    border-radius: 8px;
                    background: var(--color_06);
                    font-size: var(--font_size_14);
                    font-weight: var(--font_weight_bold);
                    color: var(--background_color_02);
                    ${hasError(meal.id) && `box-shadow: 0 0 0 2px ${ERROR};`}
                  `}
                >
                  <button
                    type="button"
                    draggable
                    aria-label={`${mealLabel} 순서 바꾸기`}
                    onDragStart={(e) => {
                      // 띠와 그 안 코너 전체가 끌린다
                      const block = e.currentTarget.closest('[data-meal]');
                      if (block) e.dataTransfer.setDragImage(block, 20, 16);
                      e.dataTransfer.effectAllowed = 'move';
                      setDrag({ kind: 'meal', index: mealIndex });
                    }}
                    onDragEnd={endDrag}
                    onKeyDown={(e) => mealKeys(e, mealIndex)}
                    css={handleCss(true)}
                  >
                    <GripVertical size={14} aria-hidden="true" />
                  </button>
                  {editing === meal.id ? (
                    <input
                      autoFocus
                      aria-label="식사 이름"
                      aria-invalid={isLong(meal.name, NAME_MAX)}
                      aria-describedby={`${noteId}-m${meal.id}`}
                      value={meal.name}
                      onChange={(e) =>
                        onMealsChange(
                          meals.map((m) => (m.id === meal.id ? { ...m, name: e.target.value } : m)),
                        )
                      }
                      onBlur={() => {
                        setEditing(null);
                        onEditMealDone?.();
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                      css={css`
                        box-sizing: border-box;
                        width: 112px;
                        height: 24px;
                        padding: 0 6px;
                        border: 0;
                        border-radius: 5px;
                        background: var(--background_color_02);
                        font-family: inherit;
                        font-size: var(--font_size_14);
                        font-weight: var(--font_weight_bold);
                        color: #000;
                      `}
                    />
                  ) : (
                    <button
                      type="button"
                      aria-label={`식사 이름 ${mealLabel} 고치기`}
                      onClick={() => setEditing(meal.id)}
                      css={css`
                        flex: 1;
                        min-width: 0;
                        overflow: hidden;
                        padding: 0;
                        border: 0;
                        background: none;
                        font-family: inherit;
                        font-size: var(--font_size_14);
                        font-weight: var(--font_weight_bold);
                        color: inherit;
                        text-align: left;
                        text-overflow: ellipsis;
                        white-space: nowrap;
                        cursor: text;
                      `}
                    >
                      {meal.name.trim() ? (
                        meal.name
                      ) : (
                        <span
                          css={css`
                            color: var(--color_03);
                          `}
                        >
                          식사 이름
                        </span>
                      )}
                    </button>
                  )}
                  {/* 마지막 식사는 삭제할 수 없어 [삭제]를 그리지 않는다. 띠 크기는 그대로 */}
                  {shown.length > 1 && (
                    <button
                      type="button"
                      aria-label={`${mealLabel} 삭제`}
                      onClick={() => setRemovingMeal(meal)}
                      css={css`
                        flex: none;
                        height: 28px;
                        margin-left: auto;
                        padding: 0 10px;
                        border: 0;
                        border-radius: 6px;
                        background: ${ERROR};
                        font-family: inherit;
                        font-size: 12px;
                        font-weight: var(--font_weight_bold);
                        color: var(--background_color_02);
                        cursor: pointer;
                      `}
                    >
                      삭제
                    </button>
                  )}
                </div>
                <LongNote id={`${noteId}-m${meal.id}`} value={meal.name} max={NAME_MAX} />
                {group.map(({ corner, index }) => {
                  const name = corner.cornerName.trim() || '새 코너';
                  const isMain = corner.mainMealYn === 'Y';
                  const draggingCorner = drag?.kind === 'corner' && drag.index === index;
                  return (
                    <div
                      key={index}
                      data-corner={index}
                      onDragOver={(e) => {
                        if (!takesFiles(e)) return overCorner(e, index);
                        e.preventDefault();
                        e.stopPropagation();
                        e.dataTransfer.dropEffect = 'copy';
                        setFileOver(index);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                          setFileOver((over) => (over === index ? null : over));
                      }}
                      onDrop={(e) => {
                        if (!takesFiles(e)) return;
                        e.preventDefault();
                        e.stopPropagation();
                        setFileOver(null);
                        onCornerFiles?.(index, e.dataTransfer.files);
                      }}
                      css={css`
                        position: relative;
                        box-sizing: border-box;
                        padding: 10px 12px;
                        border: 1px solid
                          ${hasError(corner.mealId, index) ? ERROR : 'var(--color_03)'};
                        border-radius: 12px;
                        background: var(--background_color_02);
                        opacity: ${draggingCorner ? 0.35 : 1};
                        ${fileOver === index &&
                        'border-color: var(--color_01); box-shadow: 0 0 0 2px var(--color_01);'}
                      `}
                    >
                      {drop?.kind === 'corner' && drop.index === index && (
                        <div aria-hidden="true" css={dropLineCss(drop.side)} />
                      )}
                      <div
                        css={css`
                          display: flex;
                          align-items: center;
                          gap: 6px;
                        `}
                      >
                        <button
                          type="button"
                          draggable
                          aria-label={`${name} 코너 순서 바꾸기`}
                          ref={(el) => {
                            if (el && focusCorner === index) {
                              el.focus();
                              setFocusCorner(null);
                            }
                          }}
                          onDragStart={(e) => {
                            const box = e.currentTarget.closest(
                              '[data-meal] > div:not(:first-child)',
                            );
                            if (box) e.dataTransfer.setDragImage(box, 20, 16);
                            e.dataTransfer.effectAllowed = 'move';
                            setDrag({ kind: 'corner', index });
                          }}
                          onDragEnd={endDrag}
                          onKeyDown={(e) => cornerKeys(e, index)}
                          css={handleCss(false)}
                        >
                          <GripVertical size={14} aria-hidden="true" />
                        </button>
                        <input
                          aria-label="코너 이름"
                          placeholder="코너 이름"
                          aria-invalid={isLong(corner.cornerName, NAME_MAX)}
                          aria-describedby={`${noteId}-c${index}`}
                          value={corner.cornerName}
                          onChange={(e) => update(index, { cornerName: e.target.value })}
                          css={css`
                            flex: 1;
                            min-width: 0;
                            height: 26px;
                            padding: 0;
                            border: 0;
                            background: none;
                            font-family: inherit;
                            font-size: 15px;
                            font-weight: var(--font_weight_bold);
                            color: #000;
                            &::placeholder {
                              color: var(--color_04);
                            }
                          `}
                        />
                        <div
                          role="group"
                          aria-label={`${name} 메인·사이드`}
                          css={css`
                            display: inline-flex;
                            flex: none;
                            padding: 2px;
                            border-radius: 6px;
                            background: var(--color_02);
                          `}
                        >
                          {(['Y', 'N'] as const).map((yn) => {
                            const on = (yn === 'Y') === isMain;
                            return (
                              <button
                                key={yn}
                                type="button"
                                aria-pressed={on}
                                onClick={() => update(index, { mainMealYn: yn })}
                                css={css`
                                  height: 20px;
                                  padding: 0 7px;
                                  border: 0;
                                  border-radius: 4px;
                                  background: ${on ? 'var(--color_06)' : 'none'};
                                  font-family: inherit;
                                  font-size: 11px;
                                  font-weight: var(--font_weight_bold);
                                  color: ${on ? 'var(--background_color_02)' : 'var(--color_05)'};
                                  cursor: pointer;
                                `}
                              >
                                {yn === 'Y' ? '메인' : '사이드'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <LongNote
                        id={`${noteId}-c${index}`}
                        value={corner.cornerName}
                        max={NAME_MAX}
                      />
                      {corner.lines.map((line, lineIndex) => (
                        <Fragment key={lineIndex}>
                          <div
                            css={css`
                              display: flex;
                              align-items: center;
                              box-sizing: border-box;
                              height: 28px;
                              margin-top: 6px;
                              padding: 0 3px 0 10px;
                              border-radius: 6px;
                              background: var(--background_color_01);
                              font-size: var(--font_size_14);
                              color: var(--color_04);
                              /* 적는 칸의 표시는 안쪽 input 이 아니라 칸 전체에 */
                              &:has(input:focus-visible) {
                                outline: 1px solid var(--color_06);
                              }
                              /* 키보드로 옮길 때만 굵게 (index.css 와 같다) */
                              html[data-keyboard] &:has(input:focus-visible) {
                                outline-width: 2px;
                              }
                              & > input {
                                outline: none;
                              }
                            `}
                          >
                            {input ? (
                              <input
                                aria-label={`${name} 메뉴 ${lineIndex + 1}`}
                                placeholder={`메뉴 ${lineIndex + 1}`}
                                aria-invalid={isLong(line, MENU_NAME_MAX)}
                                aria-describedby={`${noteId}-l${index}-${lineIndex}`}
                                value={line}
                                onChange={(e) =>
                                  update(index, setLine(corner, lineIndex, e.target.value))
                                }
                                css={css`
                                  flex: 1;
                                  min-width: 0;
                                  padding: 0;
                                  border: 0;
                                  background: none;
                                  font-family: inherit;
                                  font-size: var(--font_size_14);
                                  color: #000;
                                  &::placeholder {
                                    color: var(--color_04);
                                  }
                                `}
                              />
                            ) : (
                              <span
                                css={css`
                                  flex: 1;
                                `}
                              >
                                메뉴 {lineIndex + 1}
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={corner.lines.length <= 1}
                              aria-label={`${name} 메뉴 ${lineIndex + 1} 삭제`}
                              onClick={() =>
                                onRemoveLine
                                  ? onRemoveLine(index, lineIndex)
                                  : update(index, removeLine(corner, lineIndex))
                              }
                              css={css`
                                display: flex;
                                flex: none;
                                align-items: center;
                                justify-content: center;
                                width: 22px;
                                height: 22px;
                                padding: 0;
                                border: 0;
                                border-radius: 4px;
                                background: none;
                                color: var(--color_05);
                                cursor: pointer;
                                &:disabled {
                                  color: var(--color_03);
                                  cursor: not-allowed;
                                }
                              `}
                            >
                              <X size={14} aria-hidden="true" />
                            </button>
                          </div>
                          <LongNote
                            id={`${noteId}-l${index}-${lineIndex}`}
                            value={line}
                            max={MENU_NAME_MAX}
                          />
                        </Fragment>
                      ))}
                      <div
                        css={css`
                          display: flex;
                          align-items: center;
                          gap: 4px;
                          height: 26px;
                          margin-top: 8px;
                        `}
                      >
                        <button
                          type="button"
                          disabled={corner.lines.length >= MAX_LINES}
                          onClick={() => update(index, addLine(corner))}
                          css={css`
                            display: flex;
                            flex: none;
                            align-items: center;
                            gap: 2px;
                            margin-right: auto;
                            padding: 0;
                            border: 0;
                            background: none;
                            font-family: inherit;
                            font-size: 13px;
                            color: var(--color_05);
                            cursor: pointer;
                            &:disabled {
                              color: var(--color_03);
                              cursor: not-allowed;
                            }
                          `}
                        >
                          <Plus size={13} aria-hidden="true" />
                          {input ? '메뉴 추가' : '메뉴 줄 추가'}
                        </button>
                        {cornerExtra?.(index)}
                        <button
                          type="button"
                          disabled={group.length <= 1}
                          aria-label={`${name} 코너 삭제`}
                          title={group.length <= 1 ? '코너가 1개 이상 있어야 해요' : undefined}
                          onClick={() => setConfirm(index)}
                          css={[
                            trashButtonCss,
                            css`
                              width: 26px;
                              height: 26px;
                            `,
                          ]}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                      {confirm === index && (
                        <ConfirmBubble
                          label={`${name} 코너 삭제 확인`}
                          title={`${name} 코너를 삭제할까요?`}
                          confirmText="삭제"
                          top={36}
                          side="right"
                          onCancel={() => setConfirm(null)}
                          onConfirm={() => {
                            setConfirm(null);
                            onCornersChange(corners.filter((_, i) => i !== index));
                          }}
                        />
                      )}
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => addCorner(meal.id)}
                  css={[
                    dashedCss,
                    css`
                      background: none;
                    `,
                  ]}
                >
                  + {mealLabel}에 코너 추가
                </button>
              </div>
            );
          })}
          <button
            type="button"
            onClick={onAddMeal}
            css={[
              dashedCss,
              css`
                background: var(--background_color_02);
              `,
            ]}
          >
            + 식사 추가
          </button>
        </div>
      )}
      {removingMeal && (
        <MealRemoveDialog
          title={`${removingMeal.name.trim() || '새 식사'}${objectJosa(removingMeal.name.trim() || '새 식사')} 모든 요일에서 삭제할까요?`}
          description={mealHasText?.(removingMeal.id) ? '적어 둔 메뉴도 지워져요.' : undefined}
          onCancel={() => setRemovingMeal(null)}
          onConfirm={() => {
            const id = removingMeal.id;
            setRemovingMeal(null);
            onRemoveMeal(id);
          }}
        />
      )}
    </section>
  );
};

export { iconButtonCss as dayCardIconButtonCss };
export default DayCard;
