/**
 * [미사용] 2026-09-30 기준 이 파일을 import 하는 곳이 없다.
 *
 * DailyMenu.tsx 가 isToday prop 으로 같은 일을 하게 되면서 남은 것으로 보인다.
 * 두 파일의 내용이 거의 같다.
 *
 * 번들에도 포함되지 않는다. 다음 정리 때까지 쓸 일이 없으면 삭제할 것.
 */
import { css } from '@emotion/react';
import { TextB16, TextB20, TextR16 } from './common/Text';
import { mainDailyMenuTime, tagData } from '../type/type';
import { useQuery } from '@tanstack/react-query';
import icNewTag from '../assets/icNewTag.svg';
import { fetchTagData } from '../api/menuApi';

const DailyMenu = ({ dayWeek, day, menuData }: mainDailyMenuTime) => {
  const menu1 = menuData?.menuDetailsList?.[0]?.subBridgeList?.[0]?.menuItemId;
  const menu2 = menuData?.menuDetailsList?.[0]?.subBridgeList?.[1]?.menuItemId;
  const menu3 = menuData?.menuDetailsList?.[1]?.subBridgeList?.[0]?.menuItemId;
  const menu4 = menuData?.menuDetailsList?.[1]?.subBridgeList?.[1]?.menuItemId;

  const { data: tagData } = useQuery({
    queryKey: ['menuTagData', menu1, menu2, menu3, menu4],
    queryFn: () => fetchTagData(menu1, menu2, menu3, menu4),
    staleTime: 5 * 60 * 1000,
  });
  const isNA = (value: string): string | JSX.Element => {
    if (value === 'N/A') {
      return '';
    } else {
      return value;
    }
  };
  return menuData?.holidayFg == 'N' && menuData?.menuDetailsList[0]?.dailyMenuDate ? (
    <div
      css={css`
        box-shadow: var(--shadow_card);
        border: var(--border_default);
        box-sizing: border-box;
        width: 220px;
        border-radius: var(--radius_card);
        margin: 0px 10px;
        background-color: var(--color_01);
      `}
    >
      <div
        css={css`
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          height: 44px;
          margin: auto;
        `}
      >
        <TextB16
          css={css`
            color: #ffffff;
          `}
        >{`${dayWeek}(${day})`}</TextB16>
      </div>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          border-radius: 0 0 var(--radius_card) var(--radius_card);
          width: 100%;
          /* height: 576px; */
          background-color: var(--background_color_02);
        `}
      >
        <div
          css={css`
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            width: 242px;
            height: 186px;
            margin-top: 20px;
          `}
        >
          <TextB20>{menuData.menuDetailsList[0].menuDetailsName}</TextB20>
          <TextB16
            css={css`
              margin-top: 12px;
              text-align: center;
              color: var(--color_01);
            `}
          >
            <div
              css={css`
                display: flex;
                justify-content: center;
                align-items: center;
                position: relative;
              `}
            >
              <div>
                {tagData?.map((v: tagData, idx: number) => {
                  if (v.menuItemId == menu1) {
                    return (
                      <img
                        key={v.menuItemId ?? idx}
                        css={css`
                          position: absolute;
                          top: -1px;
                          left: -20px;
                        `}
                        src={icNewTag}
                        alt="New Tag"
                      />
                    );
                  }
                })}
              </div>
              {isNA(menuData.menuDetailsList[0].subBridgeList[0].menuItemName)}
            </div>
          </TextB16>
          <TextR16
            css={css`
              margin-top: 6px;
              text-align: center;
            `}
          >
            <div
              css={css`
                display: flex;
                justify-content: center;
                align-items: center;
                position: relative;
              `}
            >
              <div>
                {tagData?.map((v: tagData, idx: number) => {
                  if (v.menuItemId == menu2) {
                    return (
                      <img
                        key={v.menuItemId ?? idx}
                        css={css`
                          position: absolute;
                          top: -1px;
                          left: -20px;
                        `}
                        src={icNewTag}
                        alt="New Tag"
                      />
                    );
                  }
                })}
              </div>
              {isNA(menuData.menuDetailsList[0].subBridgeList[1].menuItemName)}
            </div>
          </TextR16>
          <TextR16
            css={css`
              margin-top: 6px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[0].subBridgeList[2].menuItemName)}
          </TextR16>
          <TextR16
            css={css`
              margin-top: 6px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[0].subBridgeList[3].menuItemName)}
          </TextR16>
          <TextR16
            css={css`
              margin-top: 6px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[0].subBridgeList[4].menuItemName)}
          </TextR16>
          <TextR16
            css={css`
              margin-top: 6px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[0].subBridgeList[5].menuItemName)}
          </TextR16>
          <hr
            css={css`
              margin-top: 20px;
              width: 80%;
            `}
          />
        </div>
        {menuData?.menuDetailsList[1]?.dailyMenuDate ? (
          <div
            css={css`
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
              width: 242px;
              margin-top: 10px;
              height: 176px;
            `}
          >
            <TextB20>{menuData?.menuDetailsList[1]?.menuDetailsName}</TextB20>
            <TextB16
              css={css`
                margin-top: 12px;
                text-align: center;
                color: var(--color_01);
              `}
            >
              <div
                css={css`
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  position: relative;
                `}
              >
                <div>
                  {tagData?.map((v: tagData, idx: number) => {
                    if (v.menuItemId == menu3) {
                      return (
                        <img
                          key={v.menuItemId ?? idx}
                          css={css`
                            position: absolute;
                            top: -1px;
                            left: -20px;
                          `}
                          src={icNewTag}
                          alt="New Tag"
                        />
                      );
                    }
                  })}
                </div>
                {isNA(menuData.menuDetailsList[1].subBridgeList[0].menuItemName)}
              </div>
            </TextB16>
            <TextR16
              css={css`
                margin-top: 6px;
                text-align: center;
                /* letter-spacing: -3px; */
              `}
            >
              <div
                css={css`
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  position: relative;
                `}
              >
                <div>
                  {tagData?.map((v: tagData, idx: number) => {
                    if (v.menuItemId == menu4) {
                      return (
                        <img
                          key={v.menuItemId ?? idx}
                          css={css`
                            position: absolute;
                            top: -1px;
                            left: -20px;
                          `}
                          src={icNewTag}
                          alt="New Tag"
                        />
                      );
                    }
                  })}
                </div>
                {isNA(menuData.menuDetailsList[1].subBridgeList[1].menuItemName)}
              </div>
            </TextR16>
            <TextR16
              css={css`
                margin-top: 6px;
                text-align: center;
              `}
            >
              {isNA(menuData?.menuDetailsList[1]?.subBridgeList[2]?.menuItemName)}
            </TextR16>
            <TextR16
              css={css`
                margin-top: 6px;
                text-align: center;
              `}
            >
              {isNA(menuData?.menuDetailsList[1]?.subBridgeList[3]?.menuItemName)}
            </TextR16>
            <TextR16
              css={css`
                margin-top: 6px;
                text-align: center;
              `}
            >
              {isNA(menuData?.menuDetailsList[1]?.subBridgeList[4]?.menuItemName)}
            </TextR16>
            <hr
              css={css`
                margin-top: 20px;
                width: 80%;
              `}
            />
          </div>
        ) : (
          <div
            css={css`
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
              width: 242px;
              margin-top: 10px;
              height: 176px;
            `}
          >
            <TextB20>{'　'}</TextB20>
            <TextB20>{'　'}</TextB20>
            <TextB20>{'　'}</TextB20>
            <TextB20>{'단일메뉴'}</TextB20>
            <TextB20>{'　'}</TextB20>
            <TextB20>{'　'}</TextB20>
            <TextB20>{'　'}</TextB20>
            <hr
              css={css`
                margin-top: 20px;
                width: 80%;
              `}
            />
          </div>
        )}
        <div
          css={css`
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            width: 242px;
            height: 174px;
            margin-top: 10px;
          `}
        >
          <TextB20>{menuData.menuDetailsList[2].menuDetailsName}</TextB20>
          <TextR16
            css={css`
              margin-top: 12px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[2].subBridgeList[0].menuItemName)}
          </TextR16>
          <TextR16
            css={css`
              margin-top: 6px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[2].subBridgeList[1].menuItemName)}
          </TextR16>
          <TextB20
            css={css`
              margin-top: 20px;
              text-align: center;
            `}
          >
            {isNA(menuData.menuDetailsList[3].menuDetailsName)}
          </TextB20>
          <TextR16
            css={css`
              margin-top: 12px;
              margin-bottom: 30px;
            `}
          >
            {isNA(menuData.menuDetailsList[3].subBridgeList[0].menuItemName)}
          </TextR16>
        </div>
      </div>
    </div>
  ) : (
    <div
      css={css`
        box-shadow: var(--shadow_card);
        border: var(--border_default);
        box-sizing: border-box;
        width: 220px;
        border-radius: var(--radius_card);
        /* margin: 0px 9px 30px 9px; */
        margin: 0px 10px;
        background-color: var(--color_01);
      `}
    >
      <div
        css={css`
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          height: 44px;
        `}
      >
        <TextB16
          css={css`
            color: #ffffff;
          `}
        >{`${dayWeek}(${day})`}</TextB16>
      </div>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          width: 100%;
          border-radius: 0 0 var(--radius_card) var(--radius_card);
          /* height: 576px; */
          background-color: var(--background_color_02);
        `}
      >
        <div
          css={css`
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            width: 242px;
            height: 576px;
          `}
        >
          <TextB20>{menuData?.holidayFg == 'Y' ? '공휴일' : '준비중입니다.'}</TextB20>
        </div>
      </div>
    </div>
  );
};

export default DailyMenu;
