import { css } from '@emotion/react';
import { ReactNode } from 'react';
import { RestaurantTemplate } from '../../type/restaurant';
import AdminButton from './AdminButton';
import { ERROR, toolbarCss, toolButtonCss } from './adminStyles';

interface TemplateTabsProps {
  templates: RestaurantTemplate[];
  selected: RestaurantTemplate;
  onSelect: (template: RestaurantTemplate) => void;
  onCreate: () => void;
  onRename: () => void;
  onCopy: () => void;
  onSetDefault: () => void;
  onDelete: () => void;
  /** 오른쪽 끝 묶음: [안내 다시 보기] [템플릿 저장] */
  right: ReactNode;
}

/** 템플릿 도구 줄 (design-spec.md 4절): 템플릿 탭 → 고른 템플릿의 버튼 → 오른쪽 끝 묶음. 높이 68 */
const TemplateTabs = ({
  templates,
  selected,
  onSelect,
  onCreate,
  onRename,
  onCopy,
  onSetDefault,
  onDelete,
  right,
}: TemplateTabsProps) => {
  const isDefault = selected.defaultYn === 'Y';
  const tabCss = css`
    position: relative;
    display: flex;
    flex: none;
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
      bottom: 0;
      left: 0;
      height: 3px;
      background: var(--color_06);
    }
  `;

  return (
    <div css={toolbarCss}>
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
          height: 68px;
          padding: 0 40px;
        `}
      >
        <div
          role="tablist"
          aria-label="템플릿"
          data-coach="tabs"
          css={css`
            display: flex;
            gap: 24px;
            height: 100%;
            min-width: 0;
            overflow-x: auto;
            overflow-y: hidden;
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
        <AdminButton
          type="button"
          onClick={onRename}
          css={[
            toolButtonCss,
            css`
              margin-left: 24px;
            `,
          ]}
        >
          이름 바꾸기
        </AdminButton>
        <AdminButton type="button" onClick={onCopy} css={toolButtonCss}>
          복제
        </AdminButton>
        {!isDefault && (
          <>
            <AdminButton type="button" onClick={onSetDefault} css={toolButtonCss}>
              기본으로 정하기
            </AdminButton>
            <AdminButton
              type="button"
              onClick={onDelete}
              css={[
                toolButtonCss,
                css`
                  color: ${ERROR};
                `,
              ]}
            >
              삭제
            </AdminButton>
          </>
        )}
        <div
          css={css`
            display: flex;
            flex: none;
            align-items: center;
            gap: 8px;
            margin-left: auto;
          `}
        >
          {right}
        </div>
      </div>
    </div>
  );
};

export default TemplateTabs;
