// 식단표의 코너 한 칸. 칸 어디를 눌러도 상세가 열리고, 이름 오른쪽 엄지는 따로 눌린다 (REQ-0001, REQ-0002)
import { css } from '@emotion/react';
import { ReactNode } from 'react';
import { isMobile } from 'react-device-detect';
import { CornerKey } from '../../api/communityApi';
import { CornerLike } from '../../hooks/useCornerLikes';
import { BoardDetail } from '../../utils/menuSections';
import ThumbButton, { cornerLabel } from './ThumbButton';

/** 식단표에서 코너로 하는 일. 관리자 미리보기에는 넘기지 않는다 */
export interface CornerActions {
  open: (corner: CornerKey) => void;
  /** 엄지 */
  like: (corner: CornerKey) => CornerLike;
}

interface CornerProps {
  detail: BoardDetail;
  /** 그날의 날짜. 관리자 미리보기에는 없다 */
  menuDate?: string;
  mealName: string;
  actions?: CornerActions;
}

const keyOf = ({ detail, menuDate, mealName }: CornerProps): CornerKey | undefined => {
  const cornerName = detail.menuDetailsName;
  return menuDate && cornerName && cornerName !== 'N/A'
    ? { menuDate, mealName, cornerName }
    : undefined;
};

/** 칸 전체를 덮는 버튼. 글자 뒤에 깔려 마우스를 올리면 칸이 표시된다 */
export const CornerOpenButton = ({ inset, ...corner }: CornerProps & { inset: string }) => {
  const key = keyOf(corner);
  if (!corner.actions || !key) return null;
  return (
    <button
      type="button"
      aria-label={`${cornerLabel(key)} 자세히 보기`}
      onClick={() => corner.actions?.open(key)}
      css={css`
        position: absolute;
        z-index: 0;
        inset: ${inset};
        padding: 0;
        border: 1px solid transparent;
        border-radius: ${isMobile ? 'var(--radius_mobile)' : '12px'};
        background: none;
        cursor: pointer;
        @media (hover: hover) {
          &:hover {
            border-color: var(--color_03);
            background: var(--background_color_01);
          }
        }
        ${isMobile && '&:active { background: var(--background_color_01); }'}
        &:focus-visible {
          outline: 2px solid var(--color_06);
          outline-offset: -2px;
        }
        /* 글자와 메뉴는 버튼 위에 보이되 누르기는 버튼이 받는다 */
        & ~ * {
          position: relative;
          pointer-events: none;
        }
      `}
    />
  );
};

/** 코너 이름은 칸 가운데, 엄지는 오른쪽 끝. 이름이 길면 엄지와 겹치지 않게 줄을 바꾼다 */
export const CornerTitle = ({
  children,
  width,
  ...corner
}: CornerProps & {
  children: ReactNode;
  /** PC 의 열 폭. 6일 이상이면 좁아서 수를 엄지 아래에 둔다 */
  width?: number;
}) => {
  const key = keyOf(corner);
  if (!corner.actions || !key) return <>{children}</>;
  const [thumbWidth, height, right] = isMobile
    ? [74, 44, 2]
    : width && width < 220
      ? [28, 36, 6]
      : [66, 36, 2];
  return (
    <div
      css={css`
        display: flex;
        justify-content: center;
        width: 100%;
        text-align: center;
        word-break: keep-all;
        overflow-wrap: anywhere;
        ${isMobile
          ? `
        & > p {
          /* 넓게 눌리는 12까지의 엄지와 화살표 자리를 양옆에 같게 비운다 */
          max-width: calc(100% - ${2 * (thumbWidth + right) + 60}px);
        }`
          : `
        /* 이름은 가운데. 길면 엄지 자리만 남기고 왼쪽 빈 곳까지 쓴다 */
        &::before,
        &::after {
          content: '';
          flex: 1 0 ${thumbWidth + right}px;
        }
        &::before {
          flex-shrink: 9999;
        }`}
      `}
    >
      {children}
      <ThumbButton
        key={Object.values(key).join()}
        corner={key}
        like={corner.actions.like(key)}
        size={{ width: thumbWidth, height }}
        css={css`
          position: absolute;
          /* 모바일은 이름 아래 여백(8)의 반만큼 올려 이름과 줄을 맞춘다 */
          top: calc(50% - ${isMobile ? 4 : 0}px);
          right: ${right}px;
          margin-top: -${height / 2}px;
        `}
      />
    </div>
  );
};
