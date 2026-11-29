// InputMenus.tsx
import { css, keyframes } from '@emotion/react';
import styled from '@emotion/styled';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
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

const DANGER = '#c62a00';
const STICKER_PRESETS = ['12월 특식', 'NEW', '인기'];
const STICKER_SHAPES = ['원형', '별', '리본', '라운드'];

const bubbleIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: none;
  }
`;

// 확인 말풍선 (요일 삭제·칸 삭제 공용): 아래 내용을 밀지 않고 덮어 띄우며, 꼬리가 누른 버튼을 가리킨다
const bubbleCss = ({ top, side }: { top: number; side: 'left' | 'right' }) => css`
  position: absolute;
  top: ${top}px;
  left: 8px;
  right: 8px;
  z-index: 5;
  padding: 10px 12px 12px;
  border: 1px solid #f0c9bd;
  border-radius: 12px;
  background: var(--background_color_02);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
  transform-origin: ${side === 'left' ? '14px 0' : 'calc(100% - 14px) 0'};
  animation: ${bubbleIn} 140ms ease-out;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
  &::before {
    content: '';
    position: absolute;
    top: -7px;
    ${side === 'left' ? 'left: 14px;' : 'right: 14px;'}
    width: 12px;
    height: 12px;
    border-top: 1px solid #f0c9bd;
    border-left: 1px solid #f0c9bd;
    background: var(--background_color_02);
    transform: rotate(45deg);
  }
`;

const InputTextMenu = styled.input`
  box-sizing: border-box;
  width: 174px;
  height: 20px;
  margin-left: 4px;
  margin-right: 8px;
  margin-bottom: 4px;
  padding: 0 6px;
  border: none;
  background-color: var(--color_02);
  border-radius: 5px;
  color: var(--color_05);
  /* 비어 있어도 입력칸인 줄 보이게 테두리를 늘 그린다 */
  box-shadow: inset 0 0 0 1px #c4c4c4;
  &:focus {
    background: var(--background_color_02);
    box-shadow: inset 0 0 0 1.5px var(--color_06);
    outline: none;
  }
`;
// 기존 줄 구조 그대로: [아이콘 20][입력 174] = 폭 214
const Row = styled.div`
  display: flex;
  align-items: center;
  width: 214px;
  margin-left: 8px;
`;
const IconSpace = styled.span`
  flex: 0 0 20px;
  height: 20px;
`;
const RowIconButton = styled.button`
  flex: 0 0 20px;
  display: flex;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
`;
const BarButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--color_03);
  border-radius: 8px;
  background: var(--background_color_02);
  cursor: pointer;
  &:disabled {
    background: transparent;
    border-color: #e2e2e2;
    cursor: not-allowed;
  }
`;
const ConfirmNo = styled.button`
  height: 26px;
  padding: 0 8px;
  border: 1px solid var(--color_03);
  border-radius: 7px;
  background: var(--background_color_02);
  color: var(--color_06);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
`;
const ConfirmYes = styled.button`
  height: 26px;
  padding: 0 8px;
  border: none;
  border-radius: 7px;
  background: ${DANGER};
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
`;
const Pill = styled.button<{ selected?: boolean }>`
  height: 28px;
  padding: 0 10px;
  border: 1px solid ${(p) => (p.selected ? 'var(--color_06)' : 'var(--color_03)')};
  border-radius: 14px;
  background: ${(p) => (p.selected ? 'var(--color_06)' : 'var(--background_color_02)')};
  color: ${(p) => (p.selected ? '#fff' : 'var(--color_06)')};
  font-size: 12px;
  font-weight: ${(p) => (p.selected ? 700 : 400)};
  cursor: pointer;
`;

const TrashIcon = ({ color }: { color: string }) => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path
      d="M4 6 H16 M8 6 V4.5 H12 V6 M6 6 L6.8 16 H13.2 L14 6 M8.6 9 V13.5 M11.4 9 V13.5"
      fill="none"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const AddBelowIcon = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path
      d="M10 3.5 V11 M6.25 7.25 H13.75 M4 15.5 H16"
      fill="none"
      stroke="#666666"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);
const RowIcon = ({ add }: { add?: boolean }) => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    <circle
      cx="10"
      cy="10"
      r="8"
      fill="none"
      stroke="#999999"
      strokeWidth="1.5"
      strokeDasharray={add ? '2.5 2' : undefined}
    />
    <path
      d={add ? 'M10 6 V14 M6 10 H14' : 'M6 10 H14'}
      stroke="#666666"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

// 스티커 팝오버(A안). 모양은 저장 방식 미정이라 선택 불가로만 보여준다.
interface StickerPopoverProps {
  value: string | null;
  title: string;
  onApply: (value: string | null) => void;
  onClose: () => void;
}
const StickerPopover = ({ value, title, onApply, onClose }: StickerPopoverProps) => {
  const [draft, setDraft] = useState(value ?? '');
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element;
      // 칩 자체 클릭은 칩의 토글이 처리한다
      if (target.closest('[data-sticker-chip]')) return;
      if (ref.current && !ref.current.contains(target)) onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [onClose]);

  const isPreset = STICKER_PRESETS.includes(draft);
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="스티커 설정"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      css={css`
        position: absolute;
        left: 150px;
        top: 34px;
        z-index: 5;
        box-sizing: border-box;
        width: 300px;
        padding: 14px 16px 16px;
        background: var(--background_color_02);
        border: 1px solid var(--color_03);
        border-radius: 15px;
        box-shadow: 0 8px 28px rgba(0, 0, 0, 0.16);
        text-align: left;
      `}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
        `}
      >
        <b
          css={css`
            font-size: 15px;
            color: var(--color_06);
          `}
        >
          스티커
        </b>
        <span
          css={css`
            flex: 1;
            font-size: 12px;
            color: var(--color_05);
          `}
        >
          {title}
        </span>
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          css={css`
            display: flex;
            width: 28px;
            height: 28px;
            align-items: center;
            justify-content: center;
            padding: 0;
            border: none;
            background: none;
            cursor: pointer;
          `}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <path
              d="M6 6 L14 14 M14 6 L6 14"
              stroke="#333333"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <p
        css={css`
          margin: 14px 0 6px;
          font-size: 12px;
          font-weight: 700;
          color: var(--color_06);
        `}
      >
        모양 <span style={{ fontWeight: 400, color: 'var(--color_05)' }}>(준비 중)</span>
      </p>
      <div
        css={css`
          display: flex;
          gap: 6px;
        `}
      >
        {STICKER_SHAPES.map((shape) => (
          <button
            key={shape}
            type="button"
            disabled
            css={css`
              flex: 1;
              height: 36px;
              border: 1px dashed var(--color_03);
              border-radius: 10px;
              background: var(--background_color_01);
              color: var(--color_05);
              font-size: 11px;
              cursor: not-allowed;
            `}
          >
            {shape}
          </button>
        ))}
      </div>
      <p
        css={css`
          margin: 14px 0 6px;
          font-size: 12px;
          font-weight: 700;
          color: var(--color_06);
        `}
      >
        문구
      </p>
      <div
        css={css`
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        `}
      >
        {STICKER_PRESETS.map((text) => (
          <Pill
            key={text}
            type="button"
            selected={draft === text}
            aria-pressed={draft === text}
            onClick={() => setDraft(text)}
          >
            {text}
          </Pill>
        ))}
        <Pill
          type="button"
          selected={!isPreset}
          aria-pressed={!isPreset}
          onClick={() => {
            if (isPreset) setDraft('');
            inputRef.current?.focus();
          }}
        >
          직접 입력
        </Pill>
      </div>
      <label
        css={css`
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
          height: 32px;
          padding: 0 10px;
          border: 1px solid var(--color_03);
          border-radius: 8px;
        `}
      >
        <input
          ref={inputRef}
          type="text"
          aria-label="스티커 문구"
          placeholder="스티커 문구"
          maxLength={20}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          css={css`
            flex: 1;
            min-width: 0;
            border: none;
            background: none;
            font-family: inherit;
            font-size: 13px;
            color: var(--color_06);
          `}
        />
        <span
          css={css`
            font-size: 11px;
            color: var(--color_05);
          `}
        >
          {draft.length}/20
        </span>
      </label>
      <div
        css={css`
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 14px;
        `}
      >
        <button
          type="button"
          onClick={() => onApply(null)}
          css={css`
            height: 32px;
            padding: 0;
            border: none;
            background: none;
            font-size: 13px;
            color: var(--color_05);
            text-decoration: underline;
            cursor: pointer;
          `}
        >
          스티커 빼기
        </button>
        <button
          type="button"
          onClick={() => onApply(draft.trim() || null)}
          css={css`
            height: 36px;
            padding: 0 20px;
            border: none;
            border-radius: 8px;
            background: var(--color_06);
            color: #fff;
            font-size: 14px;
            font-weight: 700;
            cursor: pointer;
          `}
        >
          적용
        </button>
      </div>
    </div>
  );
};

const InputMenus = ({ menuData, day, dayWeek, onChange }: InputMenusProps) => {
  const [item, setItem] = useState<adminMenu>(menuData);
  // 열린 UI: 칸 삭제 확인(칸 인덱스), 스티커 팝오버(칸 인덱스), 날 삭제 확인
  const [armedDetail, setArmedDetail] = useState<number | null>(null);
  const [stickerDetail, setStickerDetail] = useState<number | null>(null);
  const [dayConfirm, setDayConfirm] = useState(false);
  // 빈 줄에 글자를 치면 새로 생긴 줄로 포커스를 옮긴다
  const [focusRow, setFocusRow] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!focusRow) return;
    const input = cardRef.current?.querySelector<HTMLInputElement>(`[data-row="${focusRow}"]`);
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    setFocusRow(null);
  }, [focusRow]);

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

  const closeBlockUi = () => {
    setArmedDetail(null);
    setStickerDetail(null);
  };

  // 누른 칸 바로 아래에 같은 구분의 빈 칸 추가 (메인은 일품 틀 5줄, 사이드는 Plus 틀 2줄)
  const addDetailBelow = (detailIndex: number, isMain: boolean) => {
    const template = DefaultAdminDataDaily(item.menuDate)[isMain ? 1 : 2];
    const newDetail = {
      ...template,
      menuDetailsName: '',
      mainMealYn: isMain ? 'Y' : 'N',
      subBridgeList: template.subBridgeList.map((row) => ({ ...row, menuItemName: '' })),
    };
    closeBlockUi();
    updateItem({
      ...item,
      menuDetailsList: [
        ...list.slice(0, detailIndex + 1),
        newDetail,
        ...list.slice(detailIndex + 1),
      ],
    });
  };

  const removeDetail = (detailIndex: number) => {
    closeBlockUi();
    updateItem({ ...item, menuDetailsList: list.filter((_, i) => i !== detailIndex) });
  };

  const removeRow = (detailIndex: number, rowIndex: number) =>
    updateDetail(detailIndex, {
      subBridgeList: list[detailIndex].subBridgeList.filter((_, i) => i !== rowIndex),
    });

  // 맨 아래 빈 줄에 글자를 치면 진짜 줄이 된다
  const addRow = (detailIndex: number, value: string) => {
    const text = value.trim();
    if (!text) return;
    const blankRow = {
      ...DefaultAdminDataDaily(item.menuDate)[0].subBridgeList[0],
      menuItemName: text,
    };
    const rows = list[detailIndex].subBridgeList;
    updateDetail(detailIndex, { subBridgeList: [...rows, blankRow] });
    setFocusRow(`${detailIndex}-${rows.length}`);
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
    setDayConfirm(false);
    if (day) {
      deleteMutation.mutate(menuData.menuDate);
    } else {
      console.error('삭제할 날짜 정보가 없습니다.');
    }
  };

  // menuDate(YYYY-MM-DD 또는 YYYYMMDD) → "12/1(화)"
  const digits = (item.menuDate ?? '').replace(/\D/g, '');
  const dateLabel = `${Number(digits.slice(-4, -2))}/${Number(digits.slice(-2))}(${String(dayWeek ?? '').charAt(0)})`;

  return (
    <div
      ref={cardRef}
      css={css`
        position: relative;
        z-index: ${stickerDetail !== null || dayConfirm ? 3 : 'auto'};
        box-shadow: ${dayConfirm ? `0 0 0 2px ${DANGER}, ` : ''}0px 2px 4px 0px rgba(0, 0, 0, 0.25);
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
        <button
          type="button"
          aria-label={`${dateLabel} 식단 삭제`}
          title="이 날 식단 삭제"
          aria-expanded={dayConfirm}
          onClick={() => setDayConfirm(true)}
          css={css`
            display: flex;
            align-items: center;
            justify-content: center;
            width: 30px;
            height: 30px;
            padding: 0;
            border: 1px solid ${dayConfirm ? DANGER : '#f0c9bd'};
            border-radius: 50%;
            background: ${dayConfirm ? '#fff1ec' : 'var(--background_color_02)'};
            cursor: pointer;
          `}
        >
          <TrashIcon color={DANGER} />
        </button>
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
      {dayConfirm && (
        <div
          role="alertdialog"
          aria-label={`${dateLabel} 식단 삭제 확인`}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setDayConfirm(false);
          }}
          // 아래 칸을 밀지 않고 머리띠 아래에 말풍선으로 덮어 띄운다
          css={bubbleCss({ top: 44, side: 'left' })}
        >
          <p
            css={css`
              margin: 0;
              font-size: 13px;
              font-weight: 700;
              color: var(--color_06);
            `}
          >
            {dateLabel} 식단을 삭제할까요?
          </p>
          <p
            css={css`
              margin: 3px 0 0;
              font-size: 12px;
              color: var(--color_05);
            `}
          >
            저장된 메뉴가 지워집니다.
          </p>
          <div
            css={css`
              display: flex;
              justify-content: flex-end;
              gap: 6px;
              margin-top: 10px;
            `}
          >
            <ConfirmNo type="button" autoFocus onClick={() => setDayConfirm(false)}>
              취소
            </ConfirmNo>
            <ConfirmYes type="button" onClick={handleDelete}>
              삭제
            </ConfirmYes>
          </div>
        </div>
      )}
      <div
        css={css`
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding-bottom: 14px;
          border-radius: 0 0 18px 18px;
          background-color: var(--background_color_01);
        `}
      >
        {item.menuDetailsList &&
          sectionIndexes.map((indexes, section) =>
            indexes.map((index1) => {
              const bridgeItem = list[index1];
              const isMain = section % 2 === 0;
              const name = bridgeItem.menuDetailsName || '새';
              const canRemove = indexes.length > 1;
              const armed = armedDetail === index1;
              const rows = bridgeItem.subBridgeList;
              return (
                <div
                  key={index1}
                  css={css`
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    padding-top: ${index1 === 0 ? 10 : 18}px;
                    ${index1 > 0 && 'border-top: 1px solid var(--color_03); margin-top: 10px;'}
                    ${armed && 'background: rgba(255, 64, 4, 0.05);'}
                    &:hover .sticker-ghost,
                    &:focus-within .sticker-ghost {
                      opacity: 1;
                    }
                  `}
                >
                  {/* 칸 위 막대: 메인|사이드 · 아래에 칸 추가 · 삭제 */}
                  <div
                    css={css`
                      display: flex;
                      align-items: center;
                      justify-content: space-between;
                      width: 214px;
                      height: 28px;
                      margin-left: 8px;
                    `}
                  >
                    <div
                      role="group"
                      aria-label={`${name} 칸 구분`}
                      css={css`
                        display: inline-flex;
                        padding: 2px;
                        border-radius: 8px;
                        background: var(--color_02);
                      `}
                    >
                      {[
                        ['Y', '메인'],
                        ['N', '사이드'],
                      ].map(([yn, label]) => {
                        const selected = (yn === 'Y') === isMain;
                        return (
                          <button
                            key={yn}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => updateDetail(index1, { mainMealYn: yn })}
                            css={css`
                              height: 24px;
                              padding: 0 10px;
                              border: none;
                              border-radius: 6px;
                              background: ${selected ? 'var(--background_color_02)' : 'none'};
                              box-shadow: ${selected ? '0 1px 2px rgba(0, 0, 0, 0.2)' : 'none'};
                              font-size: 12px;
                              font-weight: 700;
                              color: ${selected ? 'var(--color_06)' : 'var(--color_05)'};
                              cursor: pointer;
                            `}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <span
                      css={css`
                        display: flex;
                        align-items: center;
                        gap: 4px;
                      `}
                    >
                      <BarButton
                        type="button"
                        aria-label={`${name} 칸 아래에 칸 추가`}
                        title="아래에 칸 추가"
                        onClick={() => addDetailBelow(index1, isMain)}
                      >
                        <AddBelowIcon />
                      </BarButton>
                      <BarButton
                        type="button"
                        disabled={!canRemove}
                        aria-label={
                          canRemove
                            ? `${name} 칸 삭제`
                            : `${name} 칸 삭제 (이 구분의 마지막 칸이라 지울 수 없음)`
                        }
                        title={canRemove ? '칸 삭제' : '이 구분의 마지막 칸이라 지울 수 없음'}
                        onClick={() => setArmedDetail(index1)}
                      >
                        <TrashIcon color={canRemove ? '#666666' : '#b3b3b3'} />
                      </BarButton>
                    </span>
                  </div>
                  {armed && (
                    <div
                      role="alertdialog"
                      aria-label={`${name} 칸 삭제 확인`}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setArmedDetail(null);
                      }}
                      css={bubbleCss({ top: (index1 === 0 ? 10 : 18) + 32, side: 'right' })}
                    >
                      <p
                        css={css`
                          margin: 0;
                          font-size: 13px;
                          font-weight: 700;
                          color: var(--color_06);
                        `}
                      >
                        {name || '이'} 칸을 삭제할까요?
                      </p>
                      <div
                        css={css`
                          display: flex;
                          justify-content: flex-end;
                          gap: 6px;
                          margin-top: 10px;
                        `}
                      >
                        <ConfirmNo type="button" autoFocus onClick={() => setArmedDetail(null)}>
                          취소
                        </ConfirmNo>
                        <ConfirmYes type="button" onClick={() => removeDetail(index1)}>
                          삭제
                        </ConfirmYes>
                      </div>
                    </div>
                  )}
                  {/* 칸 이름 + 스티커 칩 */}
                  <Row
                    css={css`
                      position: relative;
                      justify-content: center;
                      margin-top: 8px;
                      margin-bottom: 6px;
                    `}
                  >
                    <input
                      type="text"
                      aria-label="메뉴 칸 이름"
                      placeholder="칸 이름"
                      maxLength={20}
                      value={bridgeItem.menuDetailsName ?? ''}
                      onChange={(e) => updateDetail(index1, { menuDetailsName: e.target.value })}
                      css={css`
                        box-sizing: border-box;
                        width: 174px;
                        height: 28px;
                        border: none;
                        background: transparent;
                        font-family: inherit;
                        font-size: 20px;
                        font-weight: 700;
                        text-align: center;
                        color: #000;
                        &::placeholder {
                          color: #8a8a8a;
                          font-weight: 400;
                          font-size: 15px;
                        }
                      `}
                    />
                    <button
                      type="button"
                      data-sticker-chip
                      className={bridgeItem.dailyMenuCategory ? undefined : 'sticker-ghost'}
                      aria-label={
                        bridgeItem.dailyMenuCategory
                          ? `스티커 편집: ${bridgeItem.dailyMenuCategory}`
                          : '스티커 추가'
                      }
                      aria-haspopup="dialog"
                      aria-expanded={stickerDetail === index1}
                      onClick={() => setStickerDetail(stickerDetail === index1 ? null : index1)}
                      css={css`
                        position: absolute;
                        right: 0;
                        top: 50%;
                        transform: translateY(-50%);
                        display: flex;
                        align-items: center;
                        gap: 2px;
                        max-width: 64px;
                        height: 22px;
                        padding: 0 7px 0 5px;
                        border-radius: 11px;
                        font-size: 11px;
                        font-weight: 700;
                        white-space: nowrap;
                        overflow: hidden;
                        cursor: pointer;
                        ${bridgeItem.dailyMenuCategory
                          ? 'border: none; background: var(--color_06); color: #fff; padding: 0 8px;'
                          : `border: 1px dashed #b3b3b3; background: var(--background_color_02); color: var(--color_05); opacity: ${stickerDetail === index1 ? 1 : 0};`}
                      `}
                    >
                      {bridgeItem.dailyMenuCategory ? (
                        <span
                          css={css`
                            overflow: hidden;
                            text-overflow: ellipsis;
                          `}
                        >
                          {bridgeItem.dailyMenuCategory}
                        </span>
                      ) : (
                        <>
                          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                            <path
                              d="M8 3 V13 M3 8 H13"
                              stroke="#666666"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                            />
                          </svg>
                          스티커
                        </>
                      )}
                    </button>
                    {stickerDetail === index1 && (
                      <StickerPopover
                        value={bridgeItem.dailyMenuCategory}
                        title={`${bridgeItem.menuDetailsName || '이름 없는 칸'} · ${dayWeek}(${day})`}
                        onClose={() => setStickerDetail(null)}
                        onApply={(value) => {
                          updateDetail(index1, { dailyMenuCategory: value });
                          setStickerDetail(null);
                        }}
                      />
                    )}
                  </Row>
                  {rows.map((data, index2) => (
                    <Row key={data.bridgeId || index2}>
                      {rows.length > 1 ? (
                        <RowIconButton
                          type="button"
                          aria-label="줄 삭제"
                          title="줄 삭제"
                          onClick={() => removeRow(index1, index2)}
                        >
                          <RowIcon />
                        </RowIconButton>
                      ) : (
                        <IconSpace />
                      )}
                      <InputTextMenu
                        aria-label="메뉴 항목"
                        data-row={`${index1}-${index2}`}
                        value={data.menuItemName}
                        onChange={(e) => handleMenuData(e, index1, index2)}
                      />
                    </Row>
                  ))}
                  {/* 맨 아래 빈 줄 = 추가 */}
                  <Row>
                    <span
                      aria-hidden="true"
                      css={css`
                        flex: 0 0 20px;
                        display: flex;
                      `}
                    >
                      <RowIcon add />
                    </span>
                    <InputTextMenu
                      aria-label="새 메뉴 항목"
                      placeholder="메뉴 추가"
                      value=""
                      onChange={(e) => addRow(index1, e.target.value)}
                      css={css`
                        background: transparent;
                        box-shadow: inset 0 0 0 1px #c4c4c4;
                        &::placeholder {
                          color: var(--color_05);
                        }
                        &:focus {
                          background: var(--background_color_02);
                          box-shadow: inset 0 0 0 1.5px var(--color_06);
                          outline: none;
                        }
                      `}
                    />
                  </Row>
                </div>
              );
            }),
          )}
      </div>
    </div>
  );
};

export default InputMenus;
