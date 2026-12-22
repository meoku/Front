import { css } from '@emotion/react';
import { RestaurantTemplate } from '../../type/restaurant';
import AdminButton from './AdminButton';
import { ERROR } from './adminStyles';

interface TemplateTabsProps {
  templates: RestaurantTemplate[];
  selected: RestaurantTemplate;
  onSelect: (template: RestaurantTemplate) => void;
  onCreate: () => void;
  onRename: () => void;
  onCopy: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
}

/** 템플릿 탭 줄과 고른 템플릿 줄 (design-spec.md 4절) */
const TemplateTabs = ({
  templates,
  selected,
  onSelect,
  onCreate,
  onRename,
  onCopy,
  onSetDefault,
  onDelete,
}: TemplateTabsProps) => {
  const isDefault = selected.defaultYn === 'Y';
  const tabCss = css`
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    font-size: var(--font_size_16);
    color: var(--color_05);
    white-space: nowrap;
    cursor: pointer;
    &[aria-selected='true'] {
      font-weight: var(--font_weight_bold);
      color: #000;
    }
    &[aria-selected='true']::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: -1px;
      left: 0;
      height: 2px;
      background: var(--color_06);
    }
  `;

  return (
    <div data-coach="tabs">
      <div
        role="tablist"
        aria-label="템플릿"
        css={css`
          display: flex;
          gap: 28px;
          height: 44px;
          overflow-x: auto;
          overflow-y: hidden;
          border-bottom: var(--border_default);
        `}
      >
        {templates.map((template) => (
          <button
            key={template.templateId}
            type="button"
            role="tab"
            aria-selected={template === selected}
            onClick={() => onSelect(template)}
            css={tabCss}
          >
            {template.templateName}
            {template.defaultYn === 'Y' && (
              <small
                css={css`
                  font-size: var(--font_size_12);
                  font-weight: var(--font_weight_regular);
                `}
              >
                (기본)
              </small>
            )}
          </button>
        ))}
        <button type="button" onClick={onCreate} css={tabCss}>
          + 새 템플릿
        </button>
      </div>
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
          height: 36px;
          margin-top: 14px;
        `}
      >
        <h2
          css={css`
            max-width: 400px;
            margin-right: 8px;
            overflow: hidden;
            font-size: var(--font_size_18);
            font-weight: var(--font_weight_bold);
            color: #000;
            text-overflow: ellipsis;
            white-space: nowrap;
          `}
        >
          {selected.templateName}
        </h2>
        <AdminButton type="button" small onClick={onRename}>
          이름 바꾸기
        </AdminButton>
        <AdminButton type="button" small onClick={onCopy}>
          복제
        </AdminButton>
        {!isDefault && (
          <>
            <AdminButton type="button" small onClick={onSetDefault}>
              기본으로 정하기
            </AdminButton>
            <AdminButton
              type="button"
              small
              onClick={onDelete}
              css={css`
                color: ${ERROR};
              `}
            >
              삭제
            </AdminButton>
          </>
        )}
      </div>
    </div>
  );
};

export default TemplateTabs;
