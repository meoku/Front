import { css } from '@emotion/react';
import { useId, useState } from 'react';
import { flushSync } from 'react-dom';
import { DraftMeal, moveItem, TemplateError } from '../../utils/template';
import { DANGER } from './CornerControls';

interface TemplateMealBarProps {
  meals: DraftMeal[];
  errors: TemplateError[];
  onChange: (meals: DraftMeal[]) => void;
  onAdd: () => void;
  onRemove: (meal: DraftMeal) => void;
}

/** 식사 줄: 이름 변경, 순서 변경(끌기 또는 좌우 화살표), 추가, 삭제 */
const TemplateMealBar = ({ meals, errors, onChange, onAdd, onRemove }: TemplateMealBarProps) => {
  const errorId = useId();
  const [dragged, setDragged] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  const endDrag = () => {
    setDragged(null);
    setDropTarget(null);
  };

  const moveByKey = (e: React.KeyboardEvent<HTMLElement>, index: number) => {
    const to = index + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0);
    if (to === index || to < 0 || to >= meals.length) return;
    e.preventDefault();
    const handle = e.currentTarget;
    // 자리를 옮긴 요소는 포커스를 잃으므로 화면에 반영한 뒤 다시 준다
    flushSync(() => onChange(moveItem(meals, index, to)));
    handle.focus();
  };

  return (
    <div
      data-guide="1"
      css={css`
        margin: 0 10px 28px;
        padding: 12px 16px;
        border: var(--border_default);
        border-radius: var(--radius_card);
        background: var(--background_color_02);
      `}
    >
      <div
        role="group"
        aria-label="식사"
        css={css`
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: var(--space_2);
        `}
      >
        <b
          css={css`
            margin-right: var(--space_2);
            font-size: 15px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          식사
        </b>
        {meals.map((meal, index) => {
          const name = meal.name.trim() || '새 식사';
          const invalid = errors.some(({ mealId }) => mealId === meal.id);
          return (
            <span
              key={meal.id}
              onDragOver={(e) => {
                if (dragged === null) return;
                e.preventDefault();
                setDropTarget(index);
              }}
              onDrop={(e) => {
                if (dragged === null) return;
                e.preventDefault();
                if (dragged !== index) onChange(moveItem(meals, dragged, index));
                endDrag();
              }}
              css={css`
                display: inline-flex;
                align-items: center;
                gap: 6px;
                box-sizing: border-box;
                height: 38px;
                padding: 0 6px 0 8px;
                border: 1px solid
                  ${invalid
                    ? DANGER
                    : dropTarget === index && dragged !== index
                      ? 'var(--color_01)'
                      : 'var(--color_03)'};
                border-radius: 8px;
                background: var(--color_02);
                opacity: ${dragged === index ? 0.5 : 1};
              `}
            >
              {/* button 은 파이어폭스에서 끌 수 없다 */}
              <span
                role="button"
                tabIndex={0}
                draggable
                aria-label={`${name} 순서 변경, ${meals.length}개 중 ${index + 1}번째. 좌우 화살표로 옮겨요`}
                title="끌거나 좌우 화살표로 순서 변경"
                onKeyDown={(e) => moveByKey(e, index)}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', name);
                  const chip = e.currentTarget.parentElement;
                  if (chip) e.dataTransfer.setDragImage(chip, 10, 19);
                  setDragged(index);
                }}
                onDragEnd={endDrag}
                css={css`
                  display: flex;
                  padding: 4px 2px;
                  color: var(--color_04);
                  cursor: grab;
                `}
              >
                <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor" aria-hidden>
                  {[3, 8, 13].map((y) => (
                    <g key={y}>
                      <circle cx="3" cy={y} r="1.5" />
                      <circle cx="9" cy={y} r="1.5" />
                    </g>
                  ))}
                </svg>
              </span>
              <input
                type="text"
                aria-label="식사 이름"
                aria-invalid={invalid}
                aria-describedby={invalid ? `${errorId}-${meal.id}` : undefined}
                placeholder="식사 이름"
                maxLength={20}
                // 이름이 빈 채로 나타나는 것은 방금 추가한 식사뿐이다
                autoFocus={!meal.name}
                value={meal.name}
                onChange={(e) =>
                  onChange(
                    meals.map((other) =>
                      other === meal ? { ...meal, name: e.target.value } : other,
                    ),
                  )
                }
                css={css`
                  width: max(64px, ${meal.name.length + 0.5}em);
                  border: 0;
                  background: none;
                  font-family: inherit;
                  font-size: 15px;
                  font-weight: var(--font_weight_bold);
                  color: #000;
                  &::placeholder {
                    font-weight: var(--font_weight_regular);
                    color: var(--color_04);
                  }
                `}
              />
              <button
                type="button"
                disabled={meals.length === 1}
                aria-label={`${name} 식사 삭제`}
                title={meals.length === 1 ? '식사가 1개 이상 있어야 해요' : '식사 삭제'}
                onClick={() => onRemove(meal)}
                css={css`
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  width: 24px;
                  height: 24px;
                  padding: 0;
                  border: 0;
                  background: none;
                  color: var(--color_05);
                  cursor: pointer;
                  &:disabled {
                    color: var(--color_03);
                    cursor: not-allowed;
                  }
                `}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </span>
          );
        })}
        <button
          type="button"
          onClick={onAdd}
          css={css`
            height: 38px;
            padding: 0 14px;
            border: 1px dashed var(--color_03);
            border-radius: 8px;
            background: none;
            font-family: inherit;
            font-size: var(--font_size_14);
            font-weight: var(--font_weight_bold);
            color: var(--color_05);
            cursor: pointer;
          `}
        >
          + 식사 추가
        </button>
      </div>
      {errors.map(({ mealId, message }) => (
        <p
          key={mealId}
          id={`${errorId}-${mealId}`}
          css={css`
            margin: var(--space_2) 0 0;
            font-size: 13px;
            font-weight: var(--font_weight_bold);
            color: ${DANGER};
          `}
        >
          {message}
        </p>
      ))}
    </div>
  );
};

export default TemplateMealBar;
