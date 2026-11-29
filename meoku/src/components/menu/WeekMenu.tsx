// 주간 식단 전체(점심 + 저녁). 메인 화면과 관리자 미리보기가 이 컴포넌트 하나로 똑같이 그린다.
import { css } from '@emotion/react';
import SectionLabel from '../common/SectionLabel';
import WeekMenuBoard, { BoardDay } from './WeekMenuBoard';

interface WeekMenuProps {
  days: BoardDay[];
  newTagIds?: number[];
}

const WeekMenu = ({ days, newTagIds }: WeekMenuProps) => (
  <>
    <SectionLabel>점심</SectionLabel>
    <WeekMenuBoard days={days} meal="lunch" newTagIds={newTagIds} />
    <div
      css={css`
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        margin-top: 10px;
        background-color: var(--background_color_01);
        position: relative;
        width: 100%;
      `}
    >
      <SectionLabel>저녁</SectionLabel>
      <WeekMenuBoard days={days} meal="dinner" newTagIds={newTagIds} />
    </div>
  </>
);

export default WeekMenu;
