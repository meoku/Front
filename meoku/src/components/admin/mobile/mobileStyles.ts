// 휴대폰 관리 화면의 공통 틀 (시안 admin-m.css)
import { css } from '@emotion/react';

/** 내용의 좌우 여백 16 */
export const contentCss = css`
  padding: 0 16px;
`;

/** 맨 아래 고정 줄이 있는 화면의 내용. 마지막 것이 줄에 가려지지 않게 비운다 */
export const bottomSpaceCss = css`
  padding-bottom: 108px;
`;

/** 맨 아래 고정 줄. 버튼은 하나나 둘, 주황 채움(data-primary)은 하나만 */
export const bottomBarCss = css`
  position: fixed;
  z-index: 10;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  box-sizing: border-box;
  padding: 12px 16px;
  border-top: var(--border_default);
  background: var(--background_color_02);
  & > button {
    flex: 1 1 0;
    box-sizing: border-box;
    min-width: 0;
    height: 48px;
    padding: 0;
    border: 1px solid var(--color_03);
    border-radius: 10px;
    background: var(--background_color_02);
    font-family: inherit;
    font-size: var(--font_size_16);
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
    white-space: nowrap;
    cursor: pointer;
  }
  & > button[data-primary] {
    border-color: var(--color_01);
    background: var(--color_01);
    color: var(--background_color_02);
  }
  & > button[aria-disabled='true'] {
    border-color: var(--color_02);
    background: var(--color_02);
    color: var(--color_05);
    cursor: not-allowed;
  }
`;

/** 고정 줄의 한 줄 상태 글자("임시 저장됨 14:20"). 버튼 윗줄을 다 쓴다 */
export const bottomNoteCss = css`
  flex: 0 0 100%;
  margin: -4px 0 0;
  font-size: 13px;
  line-height: 16px;
  text-align: center;
  color: var(--color_05);
`;
