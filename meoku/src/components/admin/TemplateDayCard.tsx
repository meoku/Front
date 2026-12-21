import { css } from '@emotion/react';
import { useId, useState } from 'react';
import {
  blankMainCorner,
  DAY_NAMES,
  dayName,
  DraftCorner,
  DraftDay,
  DraftMeal,
  TemplateError,
} from '../../utils/template';
import {
  AddBelowIcon,
  BarButton,
  ConfirmBubble,
  DANGER,
  MainSideToggle,
  TrashIcon,
} from './CornerControls';

interface TemplateDayCardProps {
  day: DraftDay;
  /** 왼쪽 요일. 뺀 식사를 다시 넣을 때 코너를 복사해 온다 */
  previousDay?: DraftDay;
  meals: DraftMeal[];
  /** 템플릿에 있는 모든 요일. 이미 있는 요일로는 바꿀 수 없다 */
  usedDays: number[];
  errors: TemplateError[];
  /** 방금 추가했거나 요일을 바꾼 카드면 요일 선택에 포커스를 둔다 */
  focusOnMount: boolean;
  onCornersChange: (corners: DraftCorner[]) => void;
  onDayOfWeekChange: (dayOfWeek: number) => void;
  onRemove: () => void;
}

const ErrorText = ({ id, children }: { id: string; children: string }) => (
  <p
    id={id}
    css={css`
      width: 214px;
      margin: 4px 0 0;
      text-align: center;
      font-size: 13px;
      font-weight: 700;
      color: ${DANGER};
    `}
  >
    {children}
  </p>
);

interface CornerNameInputProps {
  value: string;
  invalid: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
}

// 긴 이름이 잘리지 않고 줄을 바꿔 다 보인다. 같은 글자를 ::after 에 그려 높이를 맞춘다
const CornerNameInput = ({ value, invalid, describedBy, onChange }: CornerNameInputProps) => (
  <div
    data-value={value}
    css={css`
      display: grid;
      width: 200px;
      margin: 8px auto 6px;
      font-size: var(--font_size_20);
      font-weight: var(--font_weight_bold);
      line-height: 28px;
      text-align: center;
      &::after,
      & > textarea {
        grid-area: 1 / 1;
        box-sizing: border-box;
        width: 100%;
        min-height: 28px;
        margin: 0;
        padding: 0 4px;
        font: inherit;
        letter-spacing: inherit;
        text-align: inherit;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      &::after {
        content: attr(data-value);
        visibility: hidden;
      }
    `}
  >
    <textarea
      rows={1}
      aria-label="코너 이름"
      aria-invalid={invalid}
      aria-describedby={describedBy}
      placeholder="코너 이름"
      maxLength={20}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\r?\n/g, ''))}
      css={css`
        border: none;
        border-radius: 5px;
        background: transparent;
        ${invalid && `box-shadow: inset 0 0 0 1px ${DANGER};`}
        color: #000;
        resize: none;
        overflow: hidden;
        &::placeholder {
          color: var(--color_04);
          font-weight: var(--font_weight_regular);
          font-size: 15px;
        }
      `}
    />
  </div>
);

const TemplateDayCard = ({
  day,
  previousDay,
  meals,
  usedDays,
  errors,
  focusOnMount,
  onCornersChange,
  onDayOfWeekChange,
  onRemove,
}: TemplateDayCardProps) => {
  const { dayOfWeek, corners } = day;
  const errorId = useId();
  const [armedCorner, setArmedCorner] = useState<number | null>(null);
  const [armedMeal, setArmedMeal] = useState<number | null>(null);
  const [dayConfirm, setDayConfirm] = useState(false);
  const canRemoveDay = usedDays.length > 1;
  const canRemoveMeal = new Set(corners.map(({ mealId }) => mealId)).size > 1;
  const dayError = errors.find(({ mealId }) => mealId === undefined);

  const updateCorner = (index: number, patch: Partial<DraftCorner>) =>
    onCornersChange(corners.map((corner, i) => (i === index ? { ...corner, ...patch } : corner)));

  // 누른 코너 바로 아래에 같은 식사·같은 구분의 빈 코너를 넣는다 (메뉴 등록 화면과 같은 규칙)
  const addCornerBelow = (index: number) => {
    setArmedCorner(null);
    onCornersChange([
      ...corners.slice(0, index + 1),
      { ...corners[index], cornerName: '' },
      ...corners.slice(index + 1),
    ]);
  };

  const removeCorner = (index: number) => {
    setArmedCorner(null);
    onCornersChange(corners.filter((_, i) => i !== index));
  };

  const removeMeal = (mealId: number) => {
    setArmedMeal(null);
    setArmedCorner(null);
    onCornersChange(corners.filter((corner) => corner.mealId !== mealId));
  };

  const restoreMeal = (mealId: number) => {
    const copied = previousDay?.corners.filter((corner) => corner.mealId === mealId) ?? [];
    onCornersChange([...corners, ...(copied.length > 0 ? copied : [blankMainCorner(mealId)])]);
  };

  return (
    <section
      aria-label={dayName(dayOfWeek)}
      data-guide="2"
      css={css`
        position: relative;
        flex: none;
        box-sizing: border-box;
        width: 232px;
        margin: 0 10px;
        border: var(--border_default);
        border-radius: var(--radius_card);
        background: var(--background_color_02);
        box-shadow: var(--shadow_card);
      `}
    >
      <div
        css={css`
          display: flex;
          justify-content: space-around;
          align-items: center;
          height: 44px;
          border-radius: var(--radius_card_inner) var(--radius_card_inner) 0 0;
          background: var(--color_02);
        `}
      >
        <select
          aria-label="요일"
          autoFocus={focusOnMount}
          value={dayOfWeek}
          onChange={(e) => onDayOfWeekChange(Number(e.target.value))}
          css={css`
            height: 32px;
            border: none;
            background: none;
            font-family: inherit;
            font-size: var(--font_size_16);
            font-weight: var(--font_weight_bold);
            color: #000;
            cursor: pointer;
          `}
        >
          {DAY_NAMES.map((name, i) => (
            <option
              key={name}
              value={i + 1}
              disabled={i + 1 !== dayOfWeek && usedDays.includes(i + 1)}
            >
              {name}
            </option>
          ))}
        </select>
        <BarButton
          type="button"
          disabled={!canRemoveDay}
          aria-label={`${dayName(dayOfWeek)} 빼기`}
          title={canRemoveDay ? '이 요일 빼기' : '요일이 1개 이상 있어야 해요'}
          onClick={() => setDayConfirm(true)}
          css={css`
            border-radius: 50%;
          `}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke={canRemoveDay ? 'var(--color_05)' : 'var(--color_03)'}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </BarButton>
      </div>
      {dayConfirm && (
        <ConfirmBubble
          label={`${dayName(dayOfWeek)} 빼기 확인`}
          title={`${dayName(dayOfWeek)}을 뺄까요?`}
          description="이 요일의 코너가 모두 빠져요."
          confirmText="빼기"
          top={50}
          side="right"
          onCancel={() => setDayConfirm(false)}
          onConfirm={onRemove}
        />
      )}
      <div
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-bottom: var(--space_3);
        `}
      >
        {dayError && <ErrorText id={`${errorId}-day`}>{dayError.message}</ErrorText>}
        {meals.map(({ id: mealId, name }) => {
          const mealName = name.trim() || '새 식사';
          // corners 안의 번호를 그대로 들고 다녀야 수정·삭제할 코너를 찾는다
          const indexes = corners.flatMap((corner, i) => (corner.mealId === mealId ? [i] : []));
          const mealError = errors.find(
            (error) => error.mealId === mealId && error.cornerIndex === undefined,
          );
          return (
            <div
              key={mealId}
              role="group"
              aria-label={mealName}
              aria-describedby={mealError && `${errorId}-meal-${mealId}`}
              css={css`
                position: relative;
              `}
            >
              <div
                css={css`
                  display: flex;
                  align-items: center;
                  gap: 10px;
                  width: 214px;
                  margin: 20px 0 2px;
                  font-size: var(--font_size_16);
                  font-weight: var(--font_weight_bold);
                  color: var(--color_05);
                  &::before,
                  &::after {
                    content: '';
                    flex: 1;
                    border-top: var(--border_default);
                  }
                `}
              >
                <span
                  css={css`
                    min-width: 0;
                    overflow-wrap: anywhere;
                    text-align: center;
                  `}
                >
                  {mealName}
                </span>
                {indexes.length > 0 && (
                  <button
                    type="button"
                    disabled={!canRemoveMeal}
                    aria-label={`${dayName(dayOfWeek)} ${mealName} 빼기`}
                    title={
                      canRemoveMeal
                        ? '이 요일에서만 식사 빼기'
                        : '요일마다 식사가 1개 이상 있어야 해요'
                    }
                    onClick={() => setArmedMeal(mealId)}
                    css={css`
                      flex: none;
                      height: 24px;
                      padding: 0 var(--space_2);
                      border: var(--border_default);
                      border-radius: var(--radius_mobile_sm);
                      background: var(--background_color_02);
                      font-family: inherit;
                      font-size: var(--font_size_12);
                      color: var(--color_05);
                      cursor: pointer;
                      &:disabled {
                        color: var(--color_03);
                        cursor: not-allowed;
                      }
                    `}
                  >
                    빼기
                  </button>
                )}
              </div>
              {armedMeal === mealId && (
                <ConfirmBubble
                  label={`${dayName(dayOfWeek)} ${mealName} 빼기 확인`}
                  title={`${dayName(dayOfWeek)} '${mealName}' 식사를 뺄까요?`}
                  description="이 요일에서만 빠져요."
                  confirmText="빼기"
                  top={32}
                  side="right"
                  onCancel={() => setArmedMeal(null)}
                  onConfirm={() => removeMeal(mealId)}
                />
              )}
              {mealError && (
                <ErrorText id={`${errorId}-meal-${mealId}`}>{mealError.message}</ErrorText>
              )}
              {indexes.length === 0 && (
                <div
                  css={css`
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    box-sizing: border-box;
                    width: 214px;
                    height: 40px;
                    margin-top: var(--space_2);
                    padding: 0 6px 0 12px;
                    border: 1px dashed var(--color_03);
                    border-radius: var(--radius_mobile_sm);
                    font-size: var(--font_size_14);
                    color: var(--color_05);
                  `}
                >
                  이 요일엔 없음
                  <button
                    type="button"
                    aria-label={`${dayName(dayOfWeek)} ${mealName} 넣기`}
                    onClick={() => restoreMeal(mealId)}
                    css={css`
                      height: 28px;
                      padding: 0 10px;
                      border: 0;
                      border-radius: var(--radius_mobile_sm);
                      background: var(--color_06);
                      color: var(--background_color_02);
                      font-family: inherit;
                      font-size: var(--font_size_12);
                      font-weight: var(--font_weight_bold);
                      cursor: pointer;
                    `}
                  >
                    넣기
                  </button>
                </div>
              )}
              {indexes.map((index, order) => {
                const { cornerName, mainMealYn } = corners[index];
                const name = cornerName || '새';
                const canRemove = indexes.length > 1;
                const cornerError = errors.find((error) => error.cornerIndex === index);
                return (
                  <div
                    key={index}
                    css={css`
                      position: relative;
                      padding-top: 18px;
                      ${order > 0 && 'border-top: var(--border_default); margin-top: 10px;'}
                      ${armedCorner === index && 'background: rgba(255, 64, 4, 0.05);'}
                    `}
                  >
                    <div
                      css={css`
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        width: 214px;
                        height: 28px;
                      `}
                    >
                      <MainSideToggle
                        label={`${name} 코너 구분`}
                        isMain={mainMealYn === 'Y'}
                        onChange={(yn) => updateCorner(index, { mainMealYn: yn })}
                      />
                      <span
                        css={css`
                          display: flex;
                          gap: var(--space_1);
                        `}
                      >
                        <BarButton
                          type="button"
                          aria-label={`${name} 코너 아래에 코너 추가`}
                          title="아래에 코너 추가"
                          onClick={() => addCornerBelow(index)}
                        >
                          <AddBelowIcon />
                        </BarButton>
                        <BarButton
                          type="button"
                          disabled={!canRemove}
                          aria-label={`${name} 코너 삭제`}
                          title={canRemove ? '코너 삭제' : '이 식사의 마지막 코너라 지울 수 없어요'}
                          onClick={() => setArmedCorner(index)}
                        >
                          <TrashIcon color={canRemove ? 'var(--color_05)' : 'var(--color_03)'} />
                        </BarButton>
                      </span>
                    </div>
                    {armedCorner === index && (
                      <ConfirmBubble
                        label={`${name} 코너 삭제 확인`}
                        title={`${name} 코너를 삭제할까요?`}
                        top={50}
                        side="right"
                        onCancel={() => setArmedCorner(null)}
                        onConfirm={() => removeCorner(index)}
                      />
                    )}
                    <CornerNameInput
                      value={cornerName}
                      invalid={Boolean(cornerError)}
                      describedBy={cornerError && `${errorId}-corner-${index}`}
                      onChange={(value) => updateCorner(index, { cornerName: value })}
                    />
                    {cornerError && (
                      <ErrorText id={`${errorId}-corner-${index}`}>{cornerError.message}</ErrorText>
                    )}
                  </div>
                );
              })}
              {indexes.length > 0 && (
                <button
                  type="button"
                  onClick={() => addCornerBelow(indexes[indexes.length - 1])}
                  css={css`
                    display: block;
                    width: 214px;
                    height: 36px;
                    margin-top: var(--space_4);
                    border: var(--border_default);
                    border-radius: var(--radius_mobile_sm);
                    background: var(--color_02);
                    font-family: inherit;
                    font-size: var(--font_size_14);
                    font-weight: var(--font_weight_bold);
                    color: var(--color_05);
                    cursor: pointer;
                  `}
                >
                  + {mealName}에 코너 추가
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default TemplateDayCard;
