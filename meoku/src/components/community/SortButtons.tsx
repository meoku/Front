// 메뉴 제안과 게시판의 순서 고르기
import { segmentCss } from './communityStyles';

interface SortButtonsProps {
  popular: boolean;
  onChange: (popular: boolean) => void;
}

const SortButtons = ({ popular, onChange }: SortButtonsProps) => (
  <>
    <button type="button" aria-pressed={popular} onClick={() => onChange(true)} css={segmentCss}>
      인기순
    </button>
    <button type="button" aria-pressed={!popular} onClick={() => onChange(false)} css={segmentCss}>
      최신순
    </button>
  </>
);

export default SortButtons;
