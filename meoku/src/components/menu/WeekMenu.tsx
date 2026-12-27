// 주간 식단 전체(식사마다 한 줄). 메인 화면과 관리자 미리보기가 이 컴포넌트 하나로 똑같이 그린다.
import { css } from '@emotion/react';
import SectionLabel from '../common/SectionLabel';
import { Fragment } from 'react';
import { CornerActions } from './CornerBox';
import WeekMenuBoard, { BoardDay } from './WeekMenuBoard';
import { TemplateContent } from '../../type/restaurant';
import { columnWidth, maxMainCorners, weekMeals } from '../../utils/boardColumns';

interface WeekMenuProps {
  days: BoardDay[];
  newTagIds?: number[];
  /** 행으로 그릴 식사 순서. 없으면 그 주 식단에서 찾는다 */
  meals?: string[];
  /** 식사 행 높이를 정할 때 쓰는 기본 템플릿 */
  template?: TemplateContent | null;
  /** 없으면 코너가 눌리지 않는다 */
  corners?: CornerActions;
}

// 식사마다 라벨 + 요일 칸 한 줄. 첫 식사는 지금 점심 자리, 둘째부터는 지금 저녁 자리 모양
const WeekMenu = ({ days, newTagIds, meals, template, corners }: WeekMenuProps) => {
  const rows = meals ?? weekMeals(template, days);
  const width = columnWidth(days.length);
  return (
    <>
      {rows.map((meal, index) => {
        const board = (
          <>
            <SectionLabel>{meal}</SectionLabel>
            <WeekMenuBoard
              days={days}
              meal={meal}
              layout={maxMainCorners(meal, template, days) >= 2 ? 'lunch' : 'dinner'}
              width={width}
              newTagIds={newTagIds}
              corners={corners}
            />
          </>
        );
        return index === 0 ? (
          <Fragment key={meal}>{board}</Fragment>
        ) : (
          <div
            key={meal}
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
            {board}
          </div>
        );
      })}
    </>
  );
};

export default WeekMenu;
