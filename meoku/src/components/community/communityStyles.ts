// 게시판·메뉴 제안 화면의 공통 모양 (시안 2-3~2-8, M2-3~M2-8)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';

export const pageCss = css`
  box-sizing: border-box;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: ${isMobile ? '12px 16px 40px' : '20px 10px 0'};
  line-height: 1.5;
  color: var(--color_06);
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

export const toolCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 44px;
  margin-bottom: ${isMobile ? 12 : 16}px;
`;

export const buttonCss = css`
  box-sizing: border-box;
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 44px;
  padding: 0 ${isMobile ? 16 : 20}px;
  border: var(--border_default);
  border-radius: 10px;
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 1;
  color: var(--color_06);
  white-space: nowrap;
  cursor: pointer;
  &:hover {
    background: var(--background_color_01);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 1px;
  }
  &:disabled {
    border-color: var(--color_02);
    background: var(--color_02);
    color: var(--color_05);
    cursor: default;
  }
`;

/** 받는 동안의 [더보기]. disabled 는 초점을 잃어 aria-disabled 를 쓰고 같은 모양을 낸다 */
export const busyButtonCss = css`
  &[aria-disabled='true'] {
    border-color: var(--color_02);
    background: var(--color_02);
    color: var(--color_05);
    cursor: default;
  }
`;

export const primaryButtonCss = css`
  &:not(:disabled),
  &:not(:disabled):hover {
    border-color: var(--color_01);
    background: var(--color_01);
    color: var(--background_color_02);
  }
`;

export const dangerButtonCss = css`
  &:not(:disabled),
  &:not(:disabled):hover {
    border-color: #c62828;
    background: #c62828;
    color: var(--background_color_02);
  }
`;

/** 글자를 적는 칸. 줄 수가 늘지 않게 크기는 고정이다 */
export const inputCss = css`
  box-sizing: border-box;
  display: block;
  width: 100%;
  height: 48px;
  padding: 0 14px;
  border: var(--border_default);
  border-radius: 10px;
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_16);
  color: #000;
  &::placeholder {
    color: var(--color_05);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -1px;
  }
`;

export const textareaCss = css`
  ${inputCss};
  height: 88px;
  padding: 11px 14px;
  line-height: 1.5;
  resize: none;
`;

export const panelCss = css`
  border: var(--border_default);
  border-radius: ${isMobile ? 'var(--radius_mobile)' : 'var(--radius_card)'};
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
`;

/** 숨김, 검토 중처럼 이름 옆에 붙는 말. 상자 없이 글자만 쓴다 */
export const tagCss = css`
  flex: none;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
  color: var(--color_05);
  white-space: nowrap;
`;

/** 식당이 쓴 것, 앞으로 나올 것 */
export const themeTagCss = css`
  ${tagCss};
  color: var(--color_01);
`;

/** 칸 이름과 글자 수. 글자 수는 이름에 섞이지 않게 label 밖에 둔다 */
export const fieldLabelCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 20px;
  margin-bottom: 8px;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
  color: var(--color_06);
  span {
    font-size: var(--font_size_12);
    font-weight: var(--font_weight_regular);
    font-variant-numeric: tabular-nums;
    color: var(--color_05);
  }
`;

/** 순서처럼 하나를 고르는 버튼 */
export const segmentCss = css`
  height: 44px;
  padding: 0 ${isMobile ? 12 : 16}px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  color: var(--color_05);
  white-space: nowrap;
  cursor: pointer;
  @media (max-width: 359px) {
    padding: 0 6px;
  }
  &[aria-pressed='true'] {
    border-color: var(--color_06);
    background: var(--background_color_02);
    font-weight: var(--font_weight_bold);
    color: #000;
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 1px;
  }
`;

export const metaCss = css`
  position: relative;
  display: flex;
  align-items: center;
  gap: ${isMobile ? 8 : 10}px;
  min-height: ${isMobile ? 44 : 32}px;
  font-size: ${isMobile ? 'var(--font_size_12)' : 'var(--font_size_14)'};
  color: var(--color_05);
  b {
    font-size: var(--font_size_14);
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
`;

/** 볼 수 없는 댓글의 자리 */
export const goneCss = css`
  padding: ${isMobile ? '8px 0 10px' : 0};
  font-size: var(--font_size_14);
  color: var(--color_05);
`;

/** 댓글 하나. 대댓글은 들여 쓴다 */
export const commentCss = (reply: boolean) => css`
  margin-left: ${reply ? (isMobile ? 20 : 36) : 0}px;
  padding: ${isMobile ? `6px 0 ${reply ? 14 : 4}px` : '14px 0 10px'};
  border-bottom: 1px solid var(--color_02);
`;

export const commentTextCss = css`
  max-width: 820px;
  margin-top: ${isMobile ? 0 : 2}px;
  font-size: var(--font_size_14);
  line-height: 1.7;
  color: #000;
  white-space: pre-line;
  overflow-wrap: anywhere;
`;

/** [답글]처럼 글자만 있는 버튼 */
export const textButtonCss = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: ${isMobile ? 44 : 32}px;
  height: ${isMobile ? 44 : 32}px;
  margin: 2px 0 0 -8px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
  cursor: pointer;
  &:hover {
    background: var(--color_02);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 1px;
  }
`;

export const suggestionNameCss = css`
  font-size: ${isMobile ? 'var(--font_size_16)' : 'var(--font_size_18)'};
  font-weight: var(--font_weight_bold);
  line-height: 1.4;
  color: #000;
`;

export const suggestionReasonCss = css`
  margin-top: 4px;
  font-size: var(--font_size_14);
  line-height: 1.6;
  color: var(--color_06);
  white-space: pre-line;
`;

/** 제안에 달린 식당의 한 줄 답 */
export const answerCss = css`
  max-width: 820px;
  box-sizing: border-box;
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--background_color_01);
  font-size: var(--font_size_14);
  line-height: 1.6;
  color: var(--color_06);
  b {
    margin-bottom: 6px;
  }
`;

export const emptyCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 240px;
  font-size: var(--font_size_16);
  color: var(--color_05);
`;
