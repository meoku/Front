import { css } from '@emotion/react';
import { useEffect, useRef } from 'react';
import { RestaurantTemplate } from '../../type/restaurant';
import AdminButton from './AdminButton';

interface TemplateTabsProps {
  templates: RestaurantTemplate[];
  selected: RestaurantTemplate;
  onSelect: (template: RestaurantTemplate) => void;
  onCreate: () => void;
  onSetDefault: () => void;
  onRename: () => void;
  onCopy: () => void;
  onDelete: () => void;
}

const tabCss = css`
  display: inline-flex;
  align-items: center;
  gap: var(--space_2);
  height: 42px;
  padding: 0 var(--space_4);
  border: var(--border_default);
  border-radius: var(--radius_mobile);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: 15px;
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
  cursor: pointer;
  &[aria-pressed='true'] {
    border-color: var(--color_06);
    background: var(--color_06);
    color: var(--background_color_02);
  }
`;

const TemplateTabs = ({
  templates,
  selected,
  onSelect,
  onCreate,
  onSetDefault,
  onRename,
  onCopy,
  onDelete,
}: TemplateTabsProps) => {
  const isDefault = selected.defaultYn === 'Y';
  const selectedRef = useRef<HTMLButtonElement>(null);
  const mounted = useRef(false);

  // 만들기·삭제·기본 설정 뒤에는 누른 버튼이 사라질 수 있어, 고른 탭으로 포커스를 옮긴다
  useEffect(() => {
    if (mounted.current) selectedRef.current?.focus();
    mounted.current = true;
  }, [selected.templateId, isDefault]);

  return (
    <div
      css={css`
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--space_4);
        margin: 0 10px 12px;
      `}
    >
      <div
        role="group"
        aria-label="템플릿 고르기"
        css={css`
          display: flex;
          flex-wrap: wrap;
          gap: var(--space_2);
        `}
      >
        {templates.map((template) => (
          <button
            key={template.templateId}
            ref={template === selected ? selectedRef : undefined}
            type="button"
            aria-pressed={template === selected}
            onClick={() => onSelect(template)}
            css={tabCss}
          >
            {template.templateName}
            {template.defaultYn === 'Y' && (
              <em
                css={css`
                  padding: 4px 6px;
                  border-radius: 5px;
                  background: var(--color_01);
                  color: var(--background_color_02);
                  font-size: var(--font_size_11);
                  font-style: normal;
                  line-height: 1;
                `}
              >
                기본
              </em>
            )}
          </button>
        ))}
        <button
          type="button"
          onClick={onCreate}
          css={[
            tabCss,
            css`
              border-style: dashed;
              background: none;
            `,
          ]}
        >
          + 새 템플릿
        </button>
      </div>
      <div
        role="group"
        aria-label={`${selected.templateName} 관리`}
        css={css`
          display: flex;
          flex: none;
          gap: 6px;
        `}
      >
        {!isDefault && (
          <AdminButton type="button" small onClick={onSetDefault}>
            기본으로 설정
          </AdminButton>
        )}
        <AdminButton type="button" small onClick={onRename}>
          이름 바꾸기
        </AdminButton>
        <AdminButton type="button" small onClick={onCopy}>
          복제
        </AdminButton>
        {!isDefault && (
          <AdminButton type="button" small onClick={onDelete}>
            삭제
          </AdminButton>
        )}
      </div>
    </div>
  );
};

export default TemplateTabs;
