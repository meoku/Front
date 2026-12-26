// 원산지 고치는 칸 (SCR-NOTICE-0004). 원산지 표기 탭과 미리보기가 같이 쓴다. 재료 하나에 한 줄, 위에서 아래로
import { css } from '@emotion/react';
import { Plus } from 'lucide-react';
import { ORIGIN_MAX, OriginError, OriginItem } from '../../utils/briefing';
import { useId, useState } from 'react';
import { FieldNote } from '../common/LimitText';
import AdminDialog from './AdminDialog';
import {
  focusFirstGuideField,
  focusGuideField,
  guideAddCss,
  guideCheckCss,
  guideDangerCss,
  guideInputCss,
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
  grid-template-columns: 44px 1fr 2fr;
  align-items: center;
  gap: 8px;
`;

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

  return (
    <div
      css={css`
        display: flex;
        flex-direction: column;
        gap: 8px;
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
        <label css={guideCheckCss}>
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
          <button
            type="button"
            aria-disabled={chosen.length === 0}
            onClick={() => chosen.length > 0 && askRemove()}
            css={guideDangerCss}
          >
            선택한 재료 지우기
          </button>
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
            <label css={guideCheckCss}>
              <input
                type="checkbox"
                aria-label={`${label} 고르기`}
                checked={chosen.includes(i)}
                onChange={() => toggle(i)}
              />
            </label>
            <input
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
            <input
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
                  grid-row: 2;
                  grid-column: 2;
                  margin-top: -4px;
                  padding: 0 14px;
                `}
              />
            )}
            {originError && (
              <FieldNote
                id={`${id}-err-${i}-origin`}
                error={originError.message}
                css={css`
                  grid-row: 2;
                  grid-column: 3;
                  margin-top: -4px;
                  padding: 0 14px;
                `}
              />
            )}
          </div>
        );
      })}
      <FieldNote
        hint={`재료 ${ORIGIN_MAX.name}자, 원산지 ${ORIGIN_MAX.origin}자까지`}
        css={css`
          margin-left: 52px;
          padding: 0 14px;
        `}
      />
      {rows.length < ORIGIN_MAX.rows && (
        <button
          type="button"
          data-guide-field="o-add"
          onClick={() => {
            onChange([...rows, { name: '', origin: '' }]);
            focusGuideField(`o-${rows.length}`);
          }}
          css={guideAddCss}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          재료 추가
        </button>
      )}
      {asking && (
        <AdminDialog
          title={`재료 ${chosen.length}개를 지울까요?`}
          description="지운 뒤 [저장하기]를 눌러야 이용자 화면에서도 빠져요."
          confirmText="지우기"
          danger
          onCancel={() => setAsking(false)}
          onConfirm={remove}
        />
      )}
    </div>
  );
};

export default OriginFields;
