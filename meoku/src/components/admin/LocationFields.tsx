// 식당 위치 고치는 칸 (SCR-WEATHER-0001). 식당 정보에서만 쓴다
import { css } from '@emotion/react';
import { Search } from 'lucide-react';
import { ReactNode } from 'react';
import { LocationEditor } from '../../hooks/useLocationEditor';
import ErrorNotice from '../common/ErrorNotice';
import Loading from '../common/Loading';
import { guideInputCss } from './guideStyles';

interface LocationFieldsProps {
  editor: LocationEditor;
  /** 오른쪽 끝의 [취소]·[위치 저장] */
  footer: ReactNode;
}

const LocationFields = ({ editor, footer }: LocationFieldsProps) => {
  if (editor.query.isError && !editor.saved)
    return <ErrorNotice onRetry={() => editor.query.refetch()} />;
  if (!editor.saved) return <Loading />;

  const noResult =
    editor.searchText !== '' &&
    !editor.searching &&
    !editor.searchFailed &&
    editor.results.length === 0;

  return (
    <>
      <div
        css={css`
          display: flex;
          flex-direction: column;
        `}
      >
        <div
          css={css`
            position: relative;
          `}
        >
          <Search
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            css={css`
              position: absolute;
              top: 13px;
              left: 14px;
              color: var(--color_05);
            `}
          />
          <input
            data-guide-field="place-search"
            aria-label="동 이름 검색"
            placeholder="동 이름으로 찾기 (예: 도곡동)"
            value={editor.text}
            onChange={(e) => editor.setText(e.target.value)}
            css={[
              guideInputCss(),
              css`
                padding-left: 42px;
              `,
            ]}
          />
        </div>
        <ul
          aria-label="검색 결과"
          css={css`
            margin-top: 8px;
          `}
        >
          {editor.results.map((location) => (
            <li key={location.locationCode}>
              <button
                type="button"
                aria-pressed={location.locationCode === editor.picked?.locationCode}
                onClick={() => editor.pick(location)}
                css={css`
                  display: block;
                  box-sizing: border-box;
                  width: 100%;
                  height: 44px;
                  padding: 0 12px;
                  border: 0;
                  border-radius: 8px;
                  background: none;
                  font-family: inherit;
                  font-size: var(--font_size_14);
                  color: var(--color_06);
                  text-align: left;
                  cursor: pointer;
                  &[aria-pressed='true'] {
                    background: var(--color_02);
                    font-weight: var(--font_weight_bold);
                    color: #000;
                  }
                  &:focus-visible {
                    outline: 2px solid var(--color_06);
                    outline-offset: -2px;
                  }
                `}
              >
                {location.fullName ?? location.locationName}
              </button>
            </li>
          ))}
        </ul>
        {(noResult || editor.searchFailed) && (
          <p
            role="status"
            css={css`
              padding: 12px;
              font-size: var(--font_size_14);
              color: var(--color_05);
            `}
          >
            {editor.searchFailed ? '찾지 못했어요. 다시 적어 주세요.' : '찾는 동네가 없어요'}
          </p>
        )}
      </div>
      <div
        css={css`
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          margin-top: 12px;
        `}
      >
        {footer}
      </div>
    </>
  );
};

export default LocationFields;
