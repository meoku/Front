// 원산지 고치는 칸 (SCR-NOTICE-0004). 원산지 표기 탭과 미리보기가 같이 쓴다. 재료 하나에 한 줄, 위에서 아래로
import { css } from '@emotion/react';
import { Plus } from 'lucide-react';
import { ORIGIN_MAX, OriginError, OriginItem } from '../../utils/briefing';
import { useId, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { FieldNote } from '../common/LimitText';
import AdminDialog from './AdminDialog';
import GrowingInput, { addAndFocus, NARROW } from './mobile/GrowingInput';
import {
  focusFirstGuideField,
  focusGuideField,
  guideAddCss,
  guideCheckCss,
  guideDangerCss,
  guideInputCss,
  guideNoteCss,
} from './guideStyles';

interface OriginFieldsProps {
  rows: OriginItem[];
  onChange: (rows: OriginItem[]) => void;
  /** 보여 줄 오류만 */
  errors: OriginError[];
}

/** 체크 | 재료 | 원산지 */
const lineCss = css`
  display: grid;
  grid-template-columns: ${isMobile ? '48px minmax(0, 2fr) minmax(0, 3fr)' : '44px 1fr 2fr'};
  align-items: center;
  gap: 8px;
  ${isMobile &&
  `${NARROW} {
    grid-template-columns: 40px minmax(0, 2fr) minmax(0, 3fr);
    gap: 4px;
  }`}
`;

/** 휴대폰은 글이 길면 늘어난다 */
const Cell = (isMobile ? GrowingInput : 'input') as 'input';

/** 휴대폰의 누르는 곳은 48 */
const tallCss =
  isMobile &&
  css`
    && {
      height: 48px;
    }
  `;

const checkCss = [
  guideCheckCss,
  isMobile &&
    css`
      width: 48px;
      height: 48px;
      ${NARROW} {
        margin: 0 -4px;
      }
    `,
];

const OriginFields = ({ rows, onChange, errors }: OriginFieldsProps) => {
  const id = useId();
  // 고른 줄 번호. 줄은 맨 아래에만 늘고, 지우면 비운다
  const [picked, setPicked] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);
  const chosen = picked.filter((i) => i < rows.length);
  const toggle = (i: number) =>
    setPicked(chosen.includes(i) ? chosen.filter((other) => other !== i) : [...chosen, i]);
  const remove = () => {
    onChange(rows.filter((_, i) => !chosen.includes(i)));
    setPicked([]);
    setAsking(false);
    focusFirstGuideField(['o-add']);
  };
  // 빈 줄뿐이면 묻지 않는다
  const askRemove = () =>
    chosen.some((i) => rows[i].name.trim() || rows[i].origin.trim()) ? setAsking(true) : remove();
  const change = (row: number, patch: Partial<OriginItem>) =>
    onChange(rows.map((r, i) => (i === row ? { ...r, ...patch } : r)));

  const add = () => onChange([...rows, { name: '', origin: '' }]);
  const removeButton = (
    <button
      type="button"
      aria-disabled={chosen.length === 0}
      onClick={() => chosen.length > 0 && askRemove()}
      css={[guideDangerCss, tallCss]}
    >
      선택한 재료 삭제
    </button>
  );
  const addButton = rows.length < ORIGIN_MAX.rows && (
    <button
      type="button"
      data-guide-field="o-add"
      onClick={() => {
        if (isMobile) return addAndFocus(add, `o-${rows.length}`);
        add();
        focusGuideField(`o-${rows.length}`);
      }}
      css={[
        guideAddCss,
        tallCss,
        isMobile &&
          css`
            flex: 1;
          `,
      ]}
    >
      <Plus size={16} strokeWidth={2} aria-hidden="true" />
      재료 추가
    </button>
  );

  return (
    <div
      css={css`
        display: flex;
        flex-direction: column;
        gap: 8px;
        /* 휴대폰은 카드의 왼쪽 여백을 줄여 칸을 넓힌다 */
        margin-left: ${isMobile ? '-8px' : 0};
      `}
    >
      <div
        css={[
          lineCss,
          css`
            font-size: var(--font_size_14);
            font-weight: var(--font_weight_bold);
            color: var(--color_05);
          `,
        ]}
      >
        <label css={checkCss}>
          <input
            type="checkbox"
            aria-label="재료 모두 고르기"
            checked={rows.length > 0 && chosen.length === rows.length}
            onChange={(e) => setPicked(e.target.checked ? rows.map((_, i) => i) : [])}
          />
        </label>
        <span aria-hidden="true">재료</span>
        <span
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
          `}
        >
          <span aria-hidden="true">원산지</span>
          {!isMobile && removeButton}
        </span>
      </div>
      {rows.map((row, i) => {
        const errorOf = (field: OriginError['field']) =>
          errors.find((e) => e.row === i && e.field === field);
        const nameError = errorOf('name');
        const originError = errorOf('origin');
        const label = row.name.trim() || '새 재료';
        return (
          <div key={i} css={lineCss}>
            <label css={checkCss}>
              <input
                type="checkbox"
                aria-label={`${label} 고르기`}
                checked={chosen.includes(i)}
                onChange={() => toggle(i)}
              />
            </label>
            <Cell
              data-guide-field={`o-${i}`}
              aria-label="재료"
              placeholder="예: 쌀"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? `${id}-err-${i}-name` : undefined}
              value={row.name}
              onChange={(e) => change(i, { name: e.target.value })}
              css={[
                guideInputCss(Boolean(nameError)),
                css`
                  font-weight: var(--font_weight_bold);
                `,
              ]}
            />
            <Cell
              aria-label={`${label} 원산지`}
              placeholder="예: 국내산"
              data-guide-field={`o-${i}-origin`}
              aria-invalid={Boolean(originError)}
              aria-describedby={originError ? `${id}-err-${i}-origin` : undefined}
              value={row.origin}
              onChange={(e) => change(i, { origin: e.target.value })}
              css={guideInputCss(Boolean(originError))}
            />
            {nameError && (
              <FieldNote
                id={`${id}-err-${i}-name`}
                error={nameError.message}
                css={css`
                  ${guideNoteCss};
                  grid-row: 2;
                  grid-column: 2;
                  margin-top: -4px;
                  ${isMobile && `${NARROW} { padding: 0 6px; }`}
                `}
              />
            )}
            {originError && (
              <FieldNote
                id={`${id}-err-${i}-origin`}
                error={originError.message}
                css={css`
                  ${guideNoteCss};
                  grid-row: 2;
                  grid-column: 3;
                  margin-top: -4px;
                  ${isMobile && `${NARROW} { padding: 0 6px; }`}
                `}
              />
            )}
          </div>
        );
      })}
      <FieldNote
        hint={`재료 ${ORIGIN_MAX.name}자, 원산지 ${ORIGIN_MAX.origin}자까지`}
        css={css`
          margin-left: ${isMobile ? 56 : 52}px;
          ${isMobile && `${NARROW} { margin-left: 44px; }`}
          padding: 0 14px;
        `}
      />
      {isMobile ? (
        <div
          css={css`
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-left: 8px;
            /* 고르면 끝까지 내려가지 않아도 지울 수 있게 [저장하기] 줄(73) 바로 위에 붙는다 */
            ${chosen.length > 0 &&
            `
              position: sticky;
              z-index: 5;
              bottom: 73px;
              padding: 8px 0;
              background: var(--background_color_02);
            `}
          `}
        >
          {addButton}
          {removeButton}
        </div>
      ) : (
        addButton
      )}
      {asking && (
        <AdminDialog
          title={`재료 ${chosen.length}개를 삭제할까요?`}
          description={
            // 원산지를 안 적은 줄은 저장되지 않아 지워도 [저장하기]가 안 켜질 수 있다 (BR-NOTICE-0005)
            chosen.some((i) => rows[i].origin.trim())
              ? '[저장하기]를 눌러야 이용자 화면에 반영돼요.'
              : '원산지를 안 적은 재료는 저장되지 않아요.'
          }
          confirmText="삭제"
          danger
          onCancel={() => setAsking(false)}
          onConfirm={remove}
        />
      )}
    </div>
  );
};

export default OriginFields;
