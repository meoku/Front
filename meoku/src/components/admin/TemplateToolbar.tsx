import { css } from '@emotion/react';
import { ReactNode } from 'react';
import { RestaurantTemplate } from '../../type/restaurant';
import AdminButton from './AdminButton';
import TemplateSelect from './TemplateSelect';
import { dangerCss, toolbarCss, toolButtonCss } from './adminStyles';

interface TemplateToolbarProps {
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

/** 템플릿 도구 줄 (design-spec.md 4절): 템플릿 고르기 → 고른 템플릿의 버튼 → 오른쪽 끝 묶음. 높이 68 */
const TemplateToolbar = ({
  templates,
  selected,
  onSelect,
  onCreate,
  onRename,
  onCopy,
  onSetDefault,
  onDelete,
  right,
}: TemplateToolbarProps) => {
  const isDefault = selected.defaultYn === 'Y';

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
        {/* 메뉴 등록과 같은 고르기 상자: 템플릿이 늘어도 버튼 자리가 그대로다 */}
        <div
          data-coach="tabs"
          css={css`
            display: flex;
            gap: 8px;
          `}
        >
          <TemplateSelect
            options={templates.map(({ templateId, templateName, defaultYn }) => ({
              templateId,
              templateName: defaultYn === 'Y' ? `${templateName} (기본)` : templateName,
            }))}
            value={selected.templateId}
            onChange={(id) => {
              const next = templates.find(({ templateId }) => templateId === id);
              if (next) onSelect(next);
            }}
          />
          <AdminButton type="button" onClick={onCreate} css={toolButtonCss}>
            + 새 템플릿
          </AdminButton>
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
            <AdminButton type="button" onClick={onDelete} css={[toolButtonCss, dangerCss]}>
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

export default TemplateToolbar;
