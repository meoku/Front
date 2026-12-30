// 제안의 종류로 목록을 거르는 칸. 이용자 화면과 관리 화면이 같이 쓴다 (BR-COMMUNITY-0023)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { SuggestionType } from '../../api/communityApi';
import SelectBox from '../common/SelectBox';

const OPTIONS: { type?: SuggestionType; label: string }[] = [
  { label: '전체' },
  { type: 'ENCORE', label: '앵콜' },
  { type: 'NEW_MENU', label: '새 메뉴' },
];

interface SuggestionTypeSelectProps {
  /** 없으면 전체 */
  type?: SuggestionType;
  onChange: (type?: SuggestionType) => void;
  className?: string;
  /** 휴대폰 관리 화면: 줄의 오른쪽 끝에 놓고 고르는 줄이 48 */
  large?: boolean;
}

const SuggestionTypeSelect = ({ type, onChange, className, large }: SuggestionTypeSelectProps) => (
  <SelectBox
    label="제안 종류"
    options={OPTIONS.map((option) => ({ value: option.type, label: option.label }))}
    value={type}
    onChange={onChange}
    className={className}
    itemHeight={large ? 48 : undefined}
    listCss={css`
      width: 104px;
      min-width: 0;
      ${large && 'left: auto; right: 0;'}
    `}
    css={css`
      width: ${isMobile ? 80 : 104}px;
      height: 44px;
    `}
  />
);

export default SuggestionTypeSelect;
