import { css } from '@emotion/react';
import { TextB20 } from './common/Text';
import WeekArrow from './common/WeekArrow';
import { useRecoilState } from 'recoil';
import timeState from '../store/atoms/time';
import { getWeekOfMonth } from '../utils/dateUtils';

interface DayProps {
  time: string;
  showArrows?: boolean;
  /** 라벨(점심/저녁)을 주차 아래에 붙일지. 화면이 따로 라벨을 그릴 땐 false. */
  showLabel?: boolean;
  /** 관리자 메인 화면 고치기: 전역 날짜 대신 이 날짜의 주를 보인다 */
  fixedDate?: Date;
}

const Day = ({ time, showArrows = true, showLabel = true, fixedDate }: DayProps) => {
  const [shownDate, setDate] = useRecoilState(timeState);
  const date = fixedDate ?? shownDate;
  return (
    <div
      css={css`
        display: flex;
        flex-wrap: nowrap;
        align-items: center;
      `}
    >
      {showArrows && (
        <WeekArrow
          css={css`
            margin-left: calc(2.4rem - 5px);
            margin-right: calc(1.625rem - 5px);
          `}
          onClick={() => setDate(new Date(date.getTime() - 7 * 24 * 60 * 60 * 1000))}
        />
      )}
      <div
        css={css`
          display: flex;
          flex-direction: column;
          /* justify-content: center; */
        `}
      >
        <div
          css={css`
            display: flex;
            flex-wrap: nowrap;
            flex-direction: column;
            width: 140px;
          `}
        >
          <p
            css={css`
              font-size: 32px;
              font-weight: bold;
              color: var(--color_01);
              text-align: center;
              cursor: pointer;
            `}
            onClick={() => setDate(new Date())}
          >
            {getWeekOfMonth(date)}
          </p>
          {showLabel && (
            <div
              css={css`
                flex-wrap: nowrap;
                margin: 6px auto;
              `}
            >
              <TextB20
                css={css`
                  color: var(--color_05);
                `}
              >
                {time}
              </TextB20>
            </div>
          )}
        </div>
      </div>
      {showArrows && (
        <WeekArrow
          next
          css={css`
            margin-left: calc(1.625rem - 5px);
            margin-right: calc(2.5rem - 5px);
          `}
          onClick={() => setDate(new Date(date.getTime() + 7 * 24 * 60 * 60 * 1000))}
        />
      )}
    </div>
  );
};

export default Day;
