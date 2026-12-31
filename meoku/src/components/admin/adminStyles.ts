// 관리 화면과 로그인의 공통 모양 (design-spec.md 0절)
import { css } from '@emotion/react';
import { STICKER_GOLD, STICKER_TEXT } from '../menu/stickerColor';

/** 오류 글자·테두리 */
export const ERROR = '#c62828';

/** 지우기·삭제 버튼: [저장하기]와 같은 채운 모양에 색만 빨강 */
export const dangerCss = css`
  border-color: ${ERROR};
  background: ${ERROR};
  color: var(--background_color_02);
`;

export const panelCss = css`
  box-sizing: border-box;
  padding: 28px;
  border: var(--border_default);
  border-radius: var(--radius_card);
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
`;

/** 식당 관리의 오른쪽 상세 */
export const detailCss = css`
  ${panelCss};
  padding: 28px 32px 12px;
`;

export const detailTitleCss = css`
  font-size: var(--font_size_24);
  font-weight: var(--font_weight_bold);
  line-height: 32px;
  color: var(--color_06);
  overflow-wrap: anywhere;
`;

/** 라벨 → 8 → 칸 → 6 → 안내 줄 한 묶음 (design-spec.md 0절) */
export const fieldCss = css`
  display: flex;
  flex-direction: column;
  gap: var(--space_2);
  & > p {
    margin-top: -2px;
  }
  & > label {
    font-size: var(--font_size_14);
    font-weight: var(--font_weight_bold);
    line-height: 20px;
    color: var(--color_06);
  }
`;

/** state: 오류면 빨간 테두리, 확인됐으면 진한 테두리. 두께는 그대로다 */
export const inputCss = (state?: 'err' | 'ok') => css`
  box-sizing: border-box;
  width: 100%;
  height: 50px;
  padding: 0 var(--space_4);
  border: 1px solid
    ${state === 'err' ? ERROR : state === 'ok' ? 'var(--color_06)' : 'var(--color_03)'};
  border-radius: var(--radius_mobile);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_16);
  color: #000;
  &::placeholder {
    color: var(--color_05);
  }
  &:focus-visible {
    /* 적는 동안에도 오류 색이 보이게 한다 */
    outline: 2px solid ${state === 'err' ? ERROR : 'var(--color_06)'};
    outline-offset: -1px;
  }
`;

/** 도구 줄 (design-spec.md 0절 "도구 줄"): 흰 띠, 높이 68, 아래 1px #ccc */
export const toolbarCss = css`
  border-bottom: var(--border_default);
  background: var(--background_color_02);
`;

/** 도구 줄의 탭: 글자와 아래 막대. 식당 안내와 이용자 의견이 쓴다 */
export const toolTabCss = css`
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  height: 100%;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_16);
  color: var(--color_05);
  white-space: nowrap;
  cursor: pointer;
  &[aria-selected='true'] {
    font-weight: var(--font_weight_bold);
    color: #000;
  }
  &[aria-selected='true']::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 3px;
    background: var(--color_06);
  }
`;

/** 붙은 스티커의 문구. 식단표의 스티커와 같은 색 */
export const stickerOnCss = css`
  border-color: ${STICKER_GOLD};
  background: ${STICKER_GOLD};
  color: ${STICKER_TEXT};
`;

/** 처리할 것이 있다는 점. 모바일 메뉴의 점과 같은 모양 */
export const dotCss = css`
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color_01);
`;

/** 도구 줄 안 버튼·선택 상자: 높이 40, 둥글기 10, 좌우 14, 글자 14 굵게 */
export const toolButtonCss = css`
  height: 40px;
  padding: 0 14px;
  border-radius: 10px;
  font-size: var(--font_size_14);
`;

/** 도구 줄의 주요 버튼: 폭 116 고정. 글자가 바뀌어도 폭이 같다 */
export const toolPrimaryCss = css`
  width: 116px;
  height: 40px;
  padding: 0;
  border-radius: 10px;
  font-size: var(--font_size_14);
`;

/** 비밀번호 변경의 "맞음" 안내 글자 (design-spec.md 2절). 바탕·테두리에는 쓰지 않는다 */
export const GOOD = '#1b7a43';

/**
 * 칸 아래 안내 줄. 글자가 없어도 자리를 차지해 상자 크기가 변하지 않는다 (BR-UX-0002).
 * 왼쪽 시작은 칸 안 글자와 같다(칸 안쪽 여백 16, audit 75)
 */
export const msgCss = (state?: 'err' | 'ok' | 'good') => css`
  box-sizing: border-box;
  height: 20px;
  margin: 0;
  padding: 0 16px;
  overflow: hidden;
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  color: ${state === 'err'
    ? ERROR
    : state === 'ok'
      ? 'var(--color_06)'
      : state === 'good'
        ? GOOD
        : 'var(--color_05)'};
`;

/** 로그인·비밀번호 변경의 큰 버튼. 처리 중에도 모양은 그대로다 */
export const bigButtonCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 50px;
  border: 0;
  border-radius: var(--radius_mobile);
  background: var(--color_01);
  font-family: inherit;
  font-size: var(--font_size_20);
  font-weight: var(--font_weight_bold);
  color: var(--background_color_02);
  cursor: pointer;
`;

export const codeCss = css`
  font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
  font-size: var(--font_size_14);
  color: var(--color_06);
`;
