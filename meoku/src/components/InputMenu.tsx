// InputMenus.tsx
import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { ChangeEvent, useEffect, useState } from 'react';
import icMinus from '/icMinus.svg';
import icClose from '/icClose.svg';
import { adminMenu, adminMenuDetails } from '../type/type';
import { toSectionIndexes } from '../utils/menuSections';
import { TextB16 } from './common/Text';
import ToggleSwitch from './common/ToggleSwitch';
import { deleteMenuData } from '../api/menuApi';
import { useMutation } from '@tanstack/react-query';
import { AxiosResponse } from 'axios';
import Loading from '../components/common/Loading';
import { DefaultAdminDataDaily } from '../utils/defaultAdminDataDaily';

interface InputMenusProps {
  menuData: adminMenu;
  day: string | number | undefined;
  dayWeek: string | number | undefined;
  onChange?: (updatedMenu: adminMenu) => void;
}

const InputTextMenu = styled.input`
  width: 174px;
  margin-left: 4px;
  margin-right: 8px;
  margin-bottom: 4px;
  background-color: var(--color_02);
  border-radius: 5px;
  color: var(--color_05);
`;
const InputMenuContainer = styled.div`
  display: flex;
  flex-direction: column;
`;
// 기존 줄 구조 그대로: [아이콘 20][입력 174] = 폭 214
const Row = styled.div`
  display: flex;
  width: 214px;
  margin-left: 8px;
`;
const IconSpace = styled.span`
  flex: 0 0 20px;
  height: 20px;
`;
const IconButton = styled.img`
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  cursor: pointer;
`;

const InputMenus = ({ menuData, day, dayWeek, onChange }: InputMenusProps) => {
  const [item, setItem] = useState<adminMenu>(menuData);

  useEffect(() => {
    const updatedMenu = { ...menuData };
    // updatedMenu.menuDetailsList.forEach((bridgeItem) => {
    //   bridgeItem.subBridgeList.forEach((subItem) => {
    //     subItem.menuItemName = subItem.menuItemName.trim();
    //   });
    // });
    if (updatedMenu.holidayFg == 'Y') {
      delete updatedMenu.menuDetailsList;
    }
    if (updatedMenu.holidayFg == 'N' && !updatedMenu.menuDetailsList) {
      updatedMenu.menuDetailsList = DefaultAdminDataDaily(updatedMenu.menuDate);
    }
    setItem(updatedMenu);
  }, [menuData]);

  const handleMenuData = (e: ChangeEvent<HTMLInputElement>, index1: number, index2: number) => {
    const newItem = { ...item };
    if (newItem.menuDetailsList) {
      newItem.menuDetailsList[index1].subBridgeList[index2].menuItemName =
        e.target.value.trim() || '';
    }
    setItem(newItem);
    if (onChange) {
      onChange(newItem);
    }
  };

  const updateItem = (updated: adminMenu) => {
    setItem(updated);
    if (onChange) {
      onChange(updated);
    }
  };

  // 템플릿(기본 틀)에서 시작해 그날 실제 나온 대로 메뉴 칸을 고친다.
  // 구역은 화면과 같은 규칙(mainMealYn 연속 구간)으로 나눈다 → utils/menuSections.ts
  const list = item.menuDetailsList ?? [];
  const sectionIndexes = toSectionIndexes(list);

  const updateDetail = (detailIndex: number, patch: Partial<adminMenuDetails>) =>
    updateItem({
      ...item,
      menuDetailsList: list.map((detail, i) =>
        i === detailIndex ? { ...detail, ...patch } : detail,
      ),
    });

  // 같은 구역 맨 뒤에 빈 메뉴 칸 추가 (메인은 일품 틀 5줄, 사이드는 Plus 틀 2줄)
  const addDetail = (section: number) => {
    const template = DefaultAdminDataDaily(item.menuDate)[section % 2 === 0 ? 1 : 2];
    const newDetail = { ...template, menuDetailsName: '' };
    const indexes = sectionIndexes[section];
    const insertAt = indexes.length > 0 ? indexes[indexes.length - 1] + 1 : list.length;
    updateItem({
      ...item,
      menuDetailsList: [...list.slice(0, insertAt), newDetail, ...list.slice(insertAt)],
    });
  };

  const removeDetail = (detailIndex: number) =>
    updateItem({ ...item, menuDetailsList: list.filter((_, i) => i !== detailIndex) });

  const removeRow = (detailIndex: number, rowIndex: number) =>
    updateDetail(detailIndex, {
      subBridgeList: list[detailIndex].subBridgeList.filter((_, i) => i !== rowIndex),
    });

  const addRow = (detailIndex: number) => {
    const blankRow = {
      ...DefaultAdminDataDaily(item.menuDate)[0].subBridgeList[0],
      menuItemName: '',
    };
    updateDetail(detailIndex, { subBridgeList: [...list[detailIndex].subBridgeList, blankRow] });
  };

  const handleToggleChange = (isOn: boolean) => {
    const updated = { ...item, holidayFg: isOn ? 'Y' : 'N' };
    setItem(updated);
    if (onChange) {
      onChange(updated);
    }
  };

  const deleteMutation = useMutation<AxiosResponse<unknown>, Error, string>({
    mutationFn: (date: string) => deleteMenuData(date),
    onSuccess: () => {
      const clearedMenu = {
        ...item,
        menuDetailsList: (item.menuDetailsList ?? []).map((bridgeItem) => ({
          ...bridgeItem,
          subBridgeList: (bridgeItem.subBridgeList ?? []).map((subItem) => ({
            ...subItem,
            menuItemName: '',
          })),
        })),
      };
      setItem(clearedMenu);
      if (onChange) {
        onChange(clearedMenu);
      }
    },
    onError: (error) => {
      console.error('메뉴 삭제에 실패했습니다.', error);
      alert('메뉴 삭제에 실패했습니다.');
    },
  });

  const handleDelete = () => {
    if (window.confirm('삭제하시겠습니까?')) {
      if (day) {
        deleteMutation.mutate(menuData.menuDate);
      } else {
        console.error('삭제할 날짜 정보가 없습니다.');
      }
    }
  };

  return (
    <div
      css={css`
        position: relative;
        box-shadow: 0px 2px 4px 0px rgba(0, 0, 0, 0.25);
        border-radius: 18px;
        margin: 0px 10px;
        background-color: var(--color_02);
      `}
    >
      {deleteMutation.status === 'pending' && (
        <div
          css={css`
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(255, 255, 255, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 999;
          `}
        >
          <Loading />
        </div>
      )}
      <div
        css={css`
          display: flex;
          justify-content: space-around;
          align-items: center;
        `}
      >
        <h6
          css={css`
            width: 40px;
            cursor: pointer;
          `}
          onClick={handleDelete}
        >
          x
        </h6>
        <TextB16
          css={css`
            display: flex;
            justify-content: center;
            align-items: center;
            height: 44px;
          `}
        >
          {`${dayWeek}(${day})`}
        </TextB16>
        <ToggleSwitch
          checked={item.holidayFg === 'Y'}
          onToggle={handleToggleChange}
          css={css`
            width: 56px;
          `}
        />
      </div>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          background-color: var(--background_color_01);
        `}
      >
        {item.menuDetailsList &&
          sectionIndexes.map((indexes, section) => (
            <div key={section}>
              {indexes.map((index1) => {
                const bridgeItem = list[index1];
                return (
                  <InputMenuContainer key={index1}>
                    <Row
                      css={css`
                        margin-top: 16px;
                        margin-bottom: 5px;
                      `}
                    >
                      {indexes.length > 1 ? (
                        <IconButton
                          src={icClose}
                          alt="메뉴 칸 삭제"
                          title="메뉴 칸 삭제"
                          onClick={() => removeDetail(index1)}
                        />
                      ) : (
                        <IconSpace />
                      )}
                      <InputTextMenu
                        aria-label="메뉴 이름"
                        placeholder="메뉴 이름"
                        maxLength={20}
                        value={bridgeItem.menuDetailsName ?? ''}
                        onChange={(e) => updateDetail(index1, { menuDetailsName: e.target.value })}
                        css={css`
                          background-color: transparent;
                          font-size: 20px;
                          font-weight: bold;
                          text-align: center;
                        `}
                      />
                    </Row>
                    <Row>
                      <IconSpace />
                      <InputTextMenu
                        aria-label="스티커 문구"
                        placeholder="스티커 (선택)"
                        maxLength={20}
                        value={bridgeItem.dailyMenuCategory ?? ''}
                        onChange={(e) =>
                          updateDetail(index1, { dailyMenuCategory: e.target.value })
                        }
                        css={css`
                          background-color: transparent;
                          border: 1px dashed var(--color_03);
                          font-size: 12px;
                          text-align: center;
                        `}
                      />
                    </Row>
                    {bridgeItem.subBridgeList.map((data, index2) => (
                      <Row key={data.bridgeId || index2}>
                        {bridgeItem.subBridgeList.length > 1 ? (
                          <IconButton
                            src={icMinus}
                            alt="줄 삭제"
                            title="줄 삭제"
                            onClick={() => removeRow(index1, index2)}
                          />
                        ) : (
                          <IconSpace />
                        )}
                        <InputTextMenu
                          aria-label="메뉴 항목"
                          value={data.menuItemName}
                          onChange={(e) => handleMenuData(e, index1, index2)}
                        />
                      </Row>
                    ))}
                    <button
                      type="button"
                      onClick={() => addRow(index1)}
                      css={css`
                        margin: 2px 0 0 32px;
                        width: 174px;
                        height: 24px;
                        border: 1px dashed var(--color_03);
                        border-radius: 5px;
                        background: transparent;
                        color: var(--color_05);
                        font-size: 13px;
                        cursor: pointer;
                      `}
                    >
                      + 메뉴 추가하기
                    </button>
                  </InputMenuContainer>
                );
              })}
              <button
                type="button"
                onClick={() => addDetail(section)}
                css={css`
                  display: block;
                  margin: 6px 0 0 8px;
                  width: 214px;
                  border: none;
                  background: none;
                  color: var(--color_05);
                  font-size: 14px;
                  font-weight: bold;
                  cursor: pointer;
                `}
              >
                + 메뉴 칸 추가
              </button>
            </div>
          ))}
        <div
          css={css`
            height: 12px;
          `}
        />
      </div>
    </div>
  );
};

export default InputMenus;
