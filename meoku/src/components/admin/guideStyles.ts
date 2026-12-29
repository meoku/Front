// 식당 안내의 칸 모양 (캔버스 2-7~2-12 `nt-*`·`gd-*`·`pn-*`)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { dangerCss, ERROR } from './adminStyles';

/** 칸 위 이름 */
export const guideLabelCss = css`
  margin: 8px 0 -4px;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
`;

/** 칸 아래 안내 줄. 휴대폰은 좁아서 긴 문장의 줄을 바꾼다 */
export const guideNoteCss = css`
  padding: 0 14px;
  ${isMobile && 'height: auto; min-height: 20px; white-space: normal; word-break: keep-all;'}
`;

/** 글 칸: 높이 44, 둥글기 10, 글자 15. 잘못되면 빨간 테두리 */
export const guideInputCss = (error = false) => css`
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 14px;
  border: 1px solid ${error ? ERROR : 'var(--color_03)'};
  border-radius: 10px;
  background: var(--background_color_02);
  font-family: inherit;
  font-size: 15px;
  color: #000;
  &::placeholder {
    color: var(--color_05);
  }
  &:focus-visible {
    outline: 2px solid ${error ? ERROR : 'var(--color_06)'};
    outline-offset: 1px;
  }
`;

const focusCss = css`
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 1px;
  }
`;

/** 테두리 버튼: 높이 44, 좌우 18, 글자 14 굵게 */
export const guideButtonCss = (primary = false) => css`
  box-sizing: border-box;
  flex: none;
  height: 44px;
  padding: 0 18px;
  border: 1px solid ${primary ? 'var(--color_01)' : 'var(--color_03)'};
  border-radius: 10px;
  background: ${primary ? 'var(--color_01)' : 'var(--background_color_02)'};
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: ${primary ? 'var(--background_color_02)' : 'var(--color_06)'};
  white-space: nowrap;
  cursor: pointer;
  &[aria-disabled='true'] {
    border-color: var(--color_02);
    background: var(--color_02);
    color: var(--color_05);
    cursor: not-allowed;
  }
  ${focusCss};
`;

export const guideDangerCss = [guideButtonCss(), dangerCss];

/** 줄 앞 체크박스: 그림 24, 둘러싼 label 44×44 가 누르는 곳이다 */
export const guideCheckCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  cursor: pointer;
  input {
    width: 24px;
    height: 24px;
    margin: 0;
    accent-color: var(--color_01);
    cursor: inherit;
  }
`;

/** 칸 옆 ×: 44×44 */
export const guideRemoveCss = css`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--color_05);
  cursor: pointer;
  &:disabled {
    color: var(--color_03);
    cursor: not-allowed;
  }
  ${focusCss};
`;

/** 점선 더하기 버튼: 높이 44 */
export const guideAddCss = css`
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 44px;
  padding: 0;
  border: 1px dashed var(--color_04);
  border-radius: 10px;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_05);
  cursor: pointer;
  &[aria-disabled='true'] {
    cursor: not-allowed;
    opacity: 0.5;
  }
  ${focusCss};
`;

/** 앞에서부터 누를 수 있는 첫 칸으로 초점을 옮긴다 (줄을 뺀 뒤: 같은 자리의 ×, 없으면 추가 버튼) */
export const focusFirstGuideField = (keys: string[]) =>
  requestAnimationFrame(() => {
    const target = keys
      .map((key) => document.querySelector(`[data-guide-field="${key}"]`) as HTMLElement | null)
      .find((el) => el && !(el as HTMLButtonElement).disabled);
    target?.focus();
  });

/** 오류가 난 칸을 찾아 초점을 옮긴다 */
export const focusGuideField = (key: string) =>
  requestAnimationFrame(() =>
    (document.querySelector(`[data-guide-field="${key}"]`) as HTMLElement | null)?.focus(),
  );

/** 화면에는 안 보이고 화면 읽기 프로그램만 읽는 글 */
export const srOnlyCss = css`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
`;
