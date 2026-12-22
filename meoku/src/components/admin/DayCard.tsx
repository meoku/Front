// 템플릿과 메뉴 등록이 같이 쓰는 날 카드 (캔버스 7-2 모양, design-spec.md 4절)
// 식사 띠 · 뺀 식사 상자 · 코너 상자 · 메뉴 줄을 카드 안에서 바로 고친다. 고치기 창은 없다
import { css } from '@emotion/react';
import { GripVertical, Plus, Trash2, X } from 'lucide-react';
import { KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import {
  cornerOrder,
  DraftCorner,
  DraftMeal,
  MAX_LINES,
  defaultLines,
  moveItem,
  TemplateError,
} from '../../utils/template';
import { ConfirmBubble } from './CornerControls';
import { ERROR } from './adminStyles';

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
`;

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
  /** 뺀 식사를 다시 넣을 때 깔 코너 */
  restoreCorners: (mealId: number) => DraftCorner[];
  /** 코너 줄 맨 아래 [코너 삭제] 앞에 붙는 것 (메뉴 등록의 [스티커]) */
  cornerExtra?: (cornerIndex: number) => ReactNode;
  /** 있으면 카드 몸 대신 그린다 (공휴일) */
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
  restoreCorners,
  cornerExtra,
  bodyOverride,
}: DayCardProps) => {
  const input = mode === 'input';
  const [confirm, setConfirm] = useState<
    { kind: 'meal'; mealId: number } | { kind: 'corner'; index: number } | null
  >(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [focusCorner, setFocusCorner] = useState<number | null>(null);
  const drag = useRef<{ kind: 'meal' | 'corner'; index: number } | null>(null);
  const presentMeals = new Set(corners.map(({ mealId }) => mealId));
  const canRemoveMeal = presentMeals.size > 1;

  useEffect(() => {
    if (editMealId !== undefined && editMealId !== null) setEditing(editMealId);
  }, [editMealId]);

  const update = (index: number, patch: Partial<DraftCorner>) =>
    onCornersChange(corners.map((corner, i) => (i === index ? { ...corner, ...patch } : corner)));

  const hasError = (mealId?: number, cornerIndex?: number) =>
    errors.some((e) => e.mealId === mealId && e.cornerIndex === cornerIndex);

  // 같은 식사·같은 종류 안에서만 옮긴다 (BR-MENU-0017)
  const moveCorner = (from: number, to: number) => {
    if (from === to) return;
    const a = corners[from];
    const b = corners[to];
    if (a.mealId !== b.mealId || a.mainMealYn !== b.mainMealYn) return;
    onCornersChange(moveItem(corners, from, to));
  };

  const cornerKeys = (e: KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const group = cornerOrder(corners, corners[index].mealId).filter(
      ({ corner }) => corner.mainMealYn === corners[index].mainMealYn,
    );
    const at = group.findIndex((item) => item.index === index);
    const target = group[at + (e.key === 'ArrowUp' ? -1 : 1)];
    if (!target) return;
    moveCorner(index, target.index);
    setFocusCorner(target.index);
  };

  const mealKeys = (e: KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const to = index + (e.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= meals.length) return;
    onMealsChange(moveItem(meals, index, to));
  };

  const addCorner = (mealId: number) => {
    // 새 코너는 늘 메인, 빈 줄 5개로 시작하고 그 식사의 메인 코너들 맨 뒤에 놓인다 (audit 73)
    const group = cornerOrder(corners, mealId);
    const mains = group.filter(({ corner }) => corner.mainMealYn === 'Y');
    const anchor = mains[mains.length - 1] ?? group[group.length - 1];
    const after = anchor ? anchor.index : corners.length - 1;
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
      css={css`
        position: relative;
        flex: none;
        box-sizing: border-box;
        width: 252px;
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
          css={css`
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 14px;
          `}
        >
          {meals.map((meal, mealIndex) => {
            const present = presentMeals.has(meal.id);
            const mealLabel = meal.name.trim() || '새 식사';
            if (!present) {
              return (
                <div
                  key={meal.id}
                  css={css`
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    box-sizing: border-box;
                    height: 32px;
                    padding: 0 4px 0 10px;
                    border: 1px dashed var(--color_03);
                    border-radius: 8px;
                    background: var(--background_color_01);
                    font-size: var(--font_size_14);
                    font-weight: var(--font_weight_bold);
                    color: var(--color_05);
                  `}
                >
                  <span>
                    {mealLabel} {input ? '(오늘 없음)' : '(이 요일 없음)'}
                  </span>
                  <button
                    type="button"
                    aria-label={`${label} ${mealLabel} 넣기`}
                    onClick={() => onCornersChange([...corners, ...restoreCorners(meal.id)])}
                    css={css`
                      height: 28px;
                      padding: 0 10px;
                      border: 0;
                      border-radius: 6px;
                      background: var(--color_06);
                      font-family: inherit;
                      font-size: 12px;
                      font-weight: var(--font_weight_bold);
                      color: var(--background_color_02);
                      cursor: pointer;
                    `}
                  >
                    넣기
                  </button>
                </div>
              );
            }
            const group = cornerOrder(corners, meal.id);
            return (
              <div
                key={meal.id}
                data-meal={meal.id}
                css={css`
                  position: relative;
                  display: flex;
                  flex-direction: column;
                  gap: 10px;
                `}
              >
                <div
                  onDragOver={(e) => drag.current?.kind === 'meal' && e.preventDefault()}
                  onDrop={() => {
                    if (drag.current?.kind === 'meal')
                      onMealsChange(moveItem(meals, drag.current.index, mealIndex));
                    drag.current = null;
                  }}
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
                    onDragStart={() => (drag.current = { kind: 'meal', index: mealIndex })}
                    onKeyDown={(e) => mealKeys(e, mealIndex)}
                    css={handleCss(true)}
                  >
                    <GripVertical size={14} aria-hidden="true" />
                  </button>
                  {editing === meal.id ? (
                    <input
                      autoFocus
                      aria-label="식사 이름"
                      maxLength={20}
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
                      {meal.name}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canRemoveMeal}
                    aria-label={`${label} ${mealLabel} 빼기`}
                    title={canRemoveMeal ? undefined : '식사가 1개 이상 있어야 해요'}
                    onClick={() => setConfirm({ kind: 'meal', mealId: meal.id })}
                    css={css`
                      flex: none;
                      height: 28px;
                      margin-left: auto;
                      padding: 0 10px;
                      border: 0;
                      border-radius: 6px;
                      background: rgba(255, 255, 255, 0.16);
                      font-family: inherit;
                      font-size: 12px;
                      font-weight: var(--font_weight_bold);
                      color: var(--background_color_02);
                      cursor: pointer;
                      &:disabled {
                        color: rgba(255, 255, 255, 0.4);
                        cursor: not-allowed;
                      }
                    `}
                  >
                    빼기
                  </button>
                </div>
                {confirm?.kind === 'meal' && confirm.mealId === meal.id && (
                  <ConfirmBubble
                    label={`${label} ${mealLabel} 빼기 확인`}
                    title={`${label}에서 ${mealLabel}을(를) 뺄까요?`}
                    description="이 식사의 코너가 모두 빠져요."
                    confirmText="빼기"
                    top={38}
                    side="right"
                    onCancel={() => setConfirm(null)}
                    onConfirm={() => {
                      setConfirm(null);
                      onCornersChange(corners.filter((corner) => corner.mealId !== meal.id));
                    }}
                  />
                )}
                {group.map(({ corner, index }) => {
                  const name = corner.cornerName.trim() || '새 코너';
                  const isMain = corner.mainMealYn === 'Y';
                  return (
                    <div
                      key={index}
                      onDragOver={(e) => {
                        const from = drag.current;
                        if (
                          from?.kind === 'corner' &&
                          corners[from.index].mealId === corner.mealId &&
                          corners[from.index].mainMealYn === corner.mainMealYn
                        )
                          e.preventDefault();
                      }}
                      onDrop={() => {
                        if (drag.current?.kind === 'corner') moveCorner(drag.current.index, index);
                        drag.current = null;
                      }}
                      css={css`
                        position: relative;
                        box-sizing: border-box;
                        padding: 10px 12px;
                        border: 1px solid
                          ${hasError(corner.mealId, index) ? ERROR : 'var(--color_03)'};
                        border-radius: 12px;
                      `}
                    >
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
                          onDragStart={() => (drag.current = { kind: 'corner', index })}
                          onKeyDown={(e) => cornerKeys(e, index)}
                          css={handleCss(false)}
                        >
                          <GripVertical size={14} aria-hidden="true" />
                        </button>
                        <input
                          aria-label="코너 이름"
                          placeholder="코너 이름"
                          maxLength={20}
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
                      {corner.lines.map((line, lineIndex) => (
                        <div
                          key={lineIndex}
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
                          `}
                        >
                          {input ? (
                            <input
                              aria-label={`${name} 메뉴 ${lineIndex + 1}`}
                              placeholder={`메뉴 ${lineIndex + 1}`}
                              value={line}
                              onChange={(e) =>
                                update(index, {
                                  lines: corner.lines.map((l, i) =>
                                    i === lineIndex ? e.target.value : l,
                                  ),
                                })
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
                            aria-label={`${name} 메뉴 ${lineIndex + 1} 줄 빼기`}
                            onClick={() =>
                              update(index, {
                                lines: corner.lines.filter((_, i) => i !== lineIndex),
                                lineData: corner.lineData?.filter((_, i) => i !== lineIndex),
                              })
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
                          onClick={() =>
                            update(index, {
                              lines: [...corner.lines, ''],
                              lineData: corner.lineData && [...corner.lineData, undefined],
                            })
                          }
                          css={css`
                            display: flex;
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
                          onClick={() => setConfirm({ kind: 'corner', index })}
                          css={[
                            iconButtonCss,
                            css`
                              width: 26px;
                              height: 26px;
                            `,
                          ]}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                      {confirm?.kind === 'corner' && confirm.index === index && (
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
    </section>
  );
};

export { iconButtonCss as dayCardIconButtonCss };
export default DayCard;
