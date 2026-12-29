// 메인 게시판 고치는 칸 (SCR-NOTICE-0003). 게시글마다 글이나 표로 적는다. 식당 안내와 미리보기가 같이 쓴다
import { css } from '@emotion/react';
import { Plus, X } from 'lucide-react';
import { ReactNode, useId, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { BRIEF_MAX, BriefingError, BriefingSheet, isTextSheet } from '../../utils/briefing';
import { FieldNote } from '../common/LimitText';
import ToggleSwitch from '../common/ToggleSwitch';
import AdminDialog from './AdminDialog';
import GrowingInput, { addAndFocus, NARROW } from './mobile/GrowingInput';
import { ERROR } from './adminStyles';
import {
  focusFirstGuideField,
  focusGuideField,
  guideAddCss,
  guideDangerCss,
  guideInputCss,
  guideLabelCss,
  guideRemoveCss,
} from './guideStyles';

interface BriefingFieldsProps {
  sheets: BriefingSheet[];
  index: number;
  onIndex: (index: number) => void;
  onChange: (sheets: BriefingSheet[]) => void;
  /** 보여 줄 오류만 */
  errors: BriefingError[];
  /** 새 장의 기준 주 */
  monday: string;
  /** 미리보기: [이 게시글 지우기] 오른쪽에 [취소]·[저장하기] */
  footer?: ReactNode;
}

const lineCss = css`
  display: grid;
  grid-template-columns: 1fr 1fr 44px;
  gap: 8px;
`;

/** 칸에 바로 붙는 안내 줄. 왼쪽 시작은 칸 안 글자와 같다 */
const noteCss = css`
  margin: -4px 0;
  padding: 0 14px;
`;

/** 표의 한 줄 아래. 잘못된 칸 바로 밑에 놓는다 */
const rowNoteCss = css`
  grid-row: 2;
  margin-top: -4px;
  padding: 0 14px;
`;

/** 표의 칸: 휴대폰은 글이 길면 늘어난다 */
const Cell = (isMobile ? GrowingInput : 'input') as 'input';
const TextBox = (isMobile ? GrowingInput : 'textarea') as 'textarea';

/** 휴대폰의 누르는 곳은 48 */
const tallCss =
  isMobile &&
  css`
    && {
      height: 48px;
    }
  `;

const KINDS = [
  { kind: 'text', label: '글' },
  { kind: 'table', label: '표' },
] as const;

const BriefingFields = ({
  sheets,
  index,
  onIndex,
  onChange,
  errors,
  monday,
  footer,
}: BriefingFieldsProps) => {
  const id = useId();
  const sheet = sheets[index];
  // 지우기 전에 묻는 중인 것: 게시글 하나 또는 줄 번호
  const [asking, setAsking] = useState<'sheet' | number | null>(null);
  const errorOf = (field: string) => errors.find((e) => e.sheet === index && e.field === field);
  // 오류 문장을 그 칸에 잇는다
  const errorId = (field: string) => `${id}-err-${field}`;
  const describe = (field: string) =>
    errorOf(field) ? { 'aria-describedby': errorId(field) } : {};
  const changeSheet = (patch: Partial<BriefingSheet>) =>
    onChange(sheets.map((other, i) => (i === index ? { ...other, ...patch } : other)));
  const changeRow = (row: number, side: 'left' | 'right', value: string) =>
    changeSheet({ rows: sheet.rows.map((r, i) => (i === row ? { ...r, [side]: value } : r)) });

  /** 더한 뒤 새 칸으로 초점을 옮긴다 */
  const addThenFocus = (add: () => void, key: string) => {
    if (isMobile) return addAndFocus(add, key);
    add();
    focusGuideField(key);
  };
  const addSheet = () => {
    onChange([
      ...sheets,
      { title: '', rows: [{ left: '', right: '' }], rotateYn: 'N', baseWeek: monday, kind: 'text' },
    ]);
    onIndex(sheets.length);
  };
  const removeSheet = () => {
    onChange(sheets.filter((_, i) => i !== index));
    onIndex(Math.max(0, index - 1));
  };

  // 글과 표를 바꿔도 적은 내용은 남긴다. 글로 바꾼 뒤 고치지 않고 돌아오면 표를 그대로 되살린다
  const isText = sheet && (sheet.kind ? sheet.kind === 'text' : isTextSheet(sheet));
  const lastTable = useRef<{ text: string; table: Partial<BriefingSheet> } | null>(null);
  const changeKind = (kind: 'text' | 'table') => {
    if (kind === 'table') {
      const last = lastTable.current;
      changeSheet(last?.text === JSON.stringify(sheet.rows) ? last.table : { kind });
      return;
    }
    const rows = sheet.rows.map(({ left, right }) => ({
      left: `${left} ${right}`.trim(),
      right: '',
    }));
    lastTable.current = {
      text: JSON.stringify(rows),
      table: { kind: 'table', rows: sheet.rows, rotateYn: sheet.rotateYn },
    };
    changeSheet({ kind, rotateYn: 'N', rows });
  };

  const removeRow = (row: number) => {
    changeSheet({ rows: sheet.rows.filter((_, j) => j !== row) });
    focusFirstGuideField([`b-${index}-x-${row}`, `b-${index}-addrow`]);
  };
  // 아무것도 안 적었으면 묻지 않는다
  const hasText = ({ left, right }: { left: string; right: string }) =>
    Boolean(left.trim() || right.trim());

  const filledRights = sheet ? sheet.rows.filter(({ right }) => right.trim()).length : 0;
  const rotateError = errorOf('rotate');
  const removeButton = (
    <button
      type="button"
      onClick={() =>
        sheet.title.trim() || sheet.rows.some(hasText) ? setAsking('sheet') : removeSheet()
      }
      css={[
        guideDangerCss,
        tallCss,
        !footer &&
          css`
            align-self: flex-start;
          `,
      ]}
    >
      이 게시글 지우기
    </button>
  );

  return (
    <>
      <div
        css={css`
          display: flex;
          flex-wrap: ${isMobile ? 'wrap' : 'nowrap'};
          gap: 8px;
          ${isMobile && `${NARROW} { gap: 4px; }`}
        `}
      >
        {sheets.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === index}
            onClick={() => onIndex(i)}
            css={[
              guideRemoveCss,
              css`
                box-sizing: border-box;
                width: auto;
                padding: 0 16px;
                border: 1px solid ${errors.some((e) => e.sheet === i) ? ERROR : 'var(--color_03)'};
                border-radius: 10px;
                background: var(--background_color_02);
                font-family: inherit;
                font-size: 15px;
                color: var(--color_05);
                &[aria-pressed='true'] {
                  border-color: ${errors.some((e) => e.sheet === i) ? ERROR : 'var(--color_06)'};
                  font-weight: var(--font_weight_bold);
                  color: #000;
                }
              `,
              isMobile &&
                css`
                  && {
                    flex: 1 1 auto;
                    height: 48px;
                    padding: 0;
                  }
                `,
            ]}
          >
            {i + 1}번 게시글
          </button>
        ))}
        {sheets.length < BRIEF_MAX.sheets && (
          <button
            type="button"
            onClick={() => addThenFocus(addSheet, `b-${sheets.length}-title`)}
            css={[
              guideAddCss,
              css`
                padding: 0 16px;
              `,
              isMobile &&
                css`
                  && {
                    flex: 1 1 auto;
                    height: 48px;
                    padding: 0;
                  }
                `,
            ]}
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            게시글 추가
          </button>
        )}
      </div>
      {sheet && (
        <>
          <div
            role="group"
            aria-label="적는 방법"
            css={css`
              display: flex;
              align-self: flex-start;
              margin-top: 8px;
              padding: 4px;
              border-radius: 10px;
              background: var(--color_02);
            `}
          >
            {KINDS.map(({ kind, label }) => {
              const on = (kind === 'text') === isText;
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={on}
                  onClick={() => !on && changeKind(kind)}
                  css={css`
                    width: 72px;
                    height: ${isMobile ? 48 : 36}px;
                    padding: 0;
                    border: 0;
                    border-radius: 7px;
                    background: ${on ? 'var(--color_06)' : 'none'};
                    font-family: inherit;
                    font-size: var(--font_size_14);
                    font-weight: var(--font_weight_bold);
                    color: ${on ? 'var(--background_color_02)' : 'var(--color_05)'};
                    cursor: pointer;
                    &:focus-visible {
                      outline: 2px solid var(--color_06);
                      outline-offset: 1px;
                    }
                  `}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span aria-hidden="true" css={guideLabelCss}>
            제목
          </span>
          <input
            data-guide-field={`b-${index}-title`}
            aria-label="제목"
            placeholder={isText ? '예: 이번 주 소식' : '예: 점심 배식 순서'}
            aria-invalid={Boolean(errorOf('title'))}
            aria-describedby={errorId('title')}
            value={sheet.title}
            onChange={(e) => changeSheet({ title: e.target.value })}
            css={[
              guideInputCss(Boolean(errorOf('title'))),
              css`
                font-weight: var(--font_weight_bold);
              `,
              isMobile &&
                css`
                  height: 48px;
                  font-size: var(--font_size_16);
                  scroll-margin: 60px 0 120px;
                `,
            ]}
          />
          <FieldNote
            id={errorId('title')}
            error={errorOf('title')?.message}
            hint={`${sheet.title.trim().length}/${BRIEF_MAX.title}자`}
            css={noteCss}
          />
          <span aria-hidden="true" css={guideLabelCss}>
            내용
          </span>
          {isText ? (
            <>
              <TextBox
                {...(isMobile && { multiline: true })}
                data-guide-field={`b-${index}-text`}
                aria-label="내용"
                placeholder="예: 금요일 점심은 특식이 나와요"
                rows={3}
                aria-invalid={Boolean(errorOf('text'))}
                aria-describedby={errorId('text')}
                value={sheet.rows.map(({ left }) => left).join('\n')}
                onChange={(e) =>
                  changeSheet({
                    rows: e.target.value.split('\n').map((left) => ({ left, right: '' })),
                  })
                }
                css={[
                  guideInputCss(Boolean(errorOf('text'))),
                  css`
                    height: 92px;
                    padding: 10px 14px;
                    line-height: 23px;
                    resize: none;
                  `,
                ]}
              />
              <FieldNote
                id={errorId('text')}
                error={errorOf('text')?.message}
                hint={`한 줄에 ${BRIEF_MAX.line}자씩 ${BRIEF_MAX.rows}줄까지 쓸 수 있어요.`}
                css={noteCss}
              />
            </>
          ) : (
            <>
              {sheet.rows.map((row, i) => {
                const leftError = errorOf(`left-${i}`);
                const rightError = errorOf(`right-${i}`);
                return (
                  <div
                    key={i}
                    css={[
                      lineCss,
                      isMobile &&
                        css`
                          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 48px;
                          align-items: start;
                          ${NARROW} {
                            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 40px;
                            gap: 4px;
                          }
                        `,
                    ]}
                  >
                    <Cell
                      data-guide-field={`b-${index}-left-${i}`}
                      aria-label={`${i + 1}번째 줄 왼쪽`}
                      placeholder="예: 11:30 ~ 12:30"
                      aria-invalid={Boolean(leftError)}
                      {...describe(`left-${i}`)}
                      value={row.left}
                      onChange={(e) => changeRow(i, 'left', e.target.value)}
                      css={guideInputCss(Boolean(leftError))}
                    />
                    <Cell
                      data-guide-field={`b-${index}-right-${i}`}
                      aria-label={`${i + 1}번째 줄 오른쪽`}
                      placeholder="예: 1·3층"
                      aria-invalid={Boolean(rightError)}
                      {...describe(`right-${i}`)}
                      value={row.right}
                      onChange={(e) => changeRow(i, 'right', e.target.value)}
                      css={guideInputCss(Boolean(rightError))}
                    />
                    <button
                      type="button"
                      aria-label={`${i + 1}번째 줄 빼기`}
                      disabled={sheet.rows.length <= 1}
                      data-guide-field={`b-${index}-x-${i}`}
                      onClick={() => (hasText(row) ? setAsking(i) : removeRow(i))}
                      css={[
                        guideRemoveCss,
                        tallCss,
                        isMobile &&
                          css`
                            width: 48px;
                            ${NARROW} {
                              margin: 0 -4px;
                            }
                          `,
                      ]}
                    >
                      <X size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                    {[`left-${i}`, `right-${i}`].map(
                      (field) =>
                        errorOf(field) && (
                          <FieldNote
                            key={field}
                            id={errorId(field)}
                            error={errorOf(field)?.message}
                            css={[
                              rowNoteCss,
                              css`
                                grid-column: ${field.startsWith('left') ? 1 : 2};
                              `,
                            ]}
                          />
                        ),
                    )}
                  </div>
                );
              })}
              <FieldNote
                hint={`한 칸에 ${BRIEF_MAX.side}자, 왼쪽만 적으면 ${BRIEF_MAX.line}자`}
                css={noteCss}
              />
              {sheet.rows.length < BRIEF_MAX.rows && (
                <button
                  type="button"
                  data-guide-field={`b-${index}-addrow`}
                  onClick={() =>
                    addThenFocus(
                      () => changeSheet({ rows: [...sheet.rows, { left: '', right: '' }] }),
                      `b-${index}-left-${sheet.rows.length}`,
                    )
                  }
                  css={[guideAddCss, tallCss]}
                >
                  <Plus size={16} strokeWidth={2} aria-hidden="true" />줄 추가
                </button>
              )}
              <div
                css={css`
                  display: flex;
                  align-items: center;
                  justify-content: space-between;
                  height: ${isMobile ? 48 : 44}px;
                  font-size: var(--font_size_14);
                  font-weight: var(--font_weight_bold);
                  color: ${rotateError ? ERROR : 'var(--color_06)'};
                `}
              >
                <label
                  htmlFor={`${id}-rotate`}
                  css={
                    isMobile &&
                    css`
                      display: flex;
                      flex: 1;
                      align-self: stretch;
                      align-items: center;
                    `
                  }
                >
                  오른쪽 칸을 매주 한 칸씩 돌리기
                </label>
                <span
                  css={
                    // 스위치(40×20)의 누르는 곳을 48×48 로 넓힌다
                    isMobile &&
                    css`
                      label::after {
                        content: '';
                        position: absolute;
                        inset: -14px -4px;
                      }
                    `
                  }
                >
                  <ToggleSwitch
                    inputProps={{
                      'data-guide-field': `b-${index}-rotate`,
                      'aria-invalid': Boolean(rotateError),
                      ...(rotateError ? { 'aria-describedby': errorId('rotate') } : {}),
                    }}
                    id={`${id}-rotate`}
                    checked={sheet.rotateYn === 'Y'}
                    // 오른쪽이 채워진 줄이 2개 이상일 때만 켤 수 있다 (BR-NOTICE-0003)
                    disabled={sheet.rotateYn === 'N' && filledRights < 2}
                    onToggle={(on) => changeSheet({ rotateYn: on ? 'Y' : 'N' })}
                  />
                </span>
              </div>
              <FieldNote id={errorId('rotate')} error={rotateError?.message} css={noteCss} />
            </>
          )}
          {footer ? (
            <div
              css={css`
                display: flex;
                align-items: center;
                gap: 8px;
                margin-top: 4px;
              `}
            >
              <span
                css={css`
                  margin-right: auto;
                `}
              >
                {removeButton}
              </span>
              {footer}
            </div>
          ) : (
            removeButton
          )}
        </>
      )}
      {!sheet && footer && (
        <div
          css={css`
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-top: 4px;
          `}
        >
          {footer}
        </div>
      )}
      {asking !== null && (
        <AdminDialog
          title={asking === 'sheet' ? '이 게시글을 지울까요?' : '이 줄을 지울까요?'}
          description="지운 뒤 [저장하기]를 눌러야 이용자 화면에서도 빠져요."
          confirmText="지우기"
          danger
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            if (asking === 'sheet') removeSheet();
            else removeRow(asking);
            setAsking(null);
          }}
        />
      )}
    </>
  );
};

export default BriefingFields;
