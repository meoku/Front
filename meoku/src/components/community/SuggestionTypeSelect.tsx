// 제안의 종류로 목록을 거르는 칸. 이용자 화면과 관리 화면이 같이 쓴다 (BR-COMMUNITY-0023)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { SuggestionType } from '../../api/communityApi';
import { TYPE_PARAMS, typeOfParam } from '../../utils/postText';

const arrow =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23333' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")";

const selectCss = css`
  box-sizing: border-box;
  flex: none;
  width: ${isMobile ? 80 : 104}px;
  height: 44px;
  padding: ${isMobile ? '0 20px 0 8px' : '0 32px 0 14px'};
  border: var(--border_default);
  border-radius: 10px;
  background: var(--background_color_02) ${arrow} no-repeat right ${isMobile ? 4 : 12}px center;
  appearance: none;
  font-family: inherit;
  /* 아이폰은 16보다 작은 칸을 누르면 화면을 확대한다 */
  font-size: ${isMobile ? 'var(--font_size_16)' : 'var(--font_size_14)'};
  color: var(--color_06);
  cursor: pointer;
  &:hover {
    background-color: var(--background_color_01);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 1px;
  }
`;

interface SuggestionTypeSelectProps {
  /** 없으면 전체 */
  type?: SuggestionType;
  onChange: (type?: SuggestionType) => void;
  className?: string;
}

const SuggestionTypeSelect = ({ type, onChange, className }: SuggestionTypeSelectProps) => (
  <select
    aria-label="제안 종류"
    value={type ? TYPE_PARAMS[type] : ''}
    onChange={(e) => onChange(typeOfParam(e.target.value))}
    className={className}
    css={selectCss}
  >
    <option value="">전체</option>
    <option value={TYPE_PARAMS.ENCORE}>앵콜</option>
    <option value={TYPE_PARAMS.NEW_MENU}>새 메뉴</option>
  </select>
);

export default SuggestionTypeSelect;
