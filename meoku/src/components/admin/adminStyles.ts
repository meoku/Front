// 관리 화면과 로그인의 공통 모양 (design-spec.md 0절)
import { css } from '@emotion/react';

/** 오류 글자·테두리 */
export const ERROR = '#c62828';

export const panelCss = css`
  box-sizing: border-box;
  padding: 28px;
  border: var(--border_default);
  border-radius: var(--radius_card);
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
`;

/** 라벨 + 칸 + 안내 줄 한 묶음 */
export const fieldCss = css`
  display: flex;
  flex-direction: column;
  gap: var(--space_2);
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
`;

/** 칸 아래 안내 줄. 글자가 없어도 자리를 차지해 상자 크기가 변하지 않는다 (BR-UX-0002) */
export const msgCss = (state?: 'err' | 'ok') => css`
  height: 20px;
  margin: 0;
  overflow: hidden;
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  color: ${state === 'err' ? ERROR : state === 'ok' ? 'var(--color_06)' : 'var(--color_05)'};
`;

export const hintCss = css`
  font-size: 13px;
  color: var(--color_05);
`;

export const errorCss = css`
  font-size: 13px;
  font-weight: var(--font_weight_bold);
  color: ${ERROR};
`;

/** 글자 버튼 */
export const textButtonCss = (danger = false) => css`
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  color: ${danger ? ERROR : 'var(--color_05)'};
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
  cursor: pointer;
  &:disabled {
    color: var(--color_04);
    cursor: not-allowed;
  }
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

/** 이용자 주소: 이 사이트 주소 + /restaurants/{주소 코드} */
export const userAddress = (addressCode: string) =>
  `${window.location.origin}/restaurants/${addressCode}`;
