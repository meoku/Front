// 관리 화면 폼·패널 공통 모양 (보드 rt.css 의 rt-panel · rt-field · rt-input · rt-hint · rt-err)
import { css } from '@emotion/react';
import { DANGER } from './CornerControls';

export const panelCss = css`
  box-sizing: border-box;
  padding: 28px;
  border: var(--border_default);
  border-radius: var(--radius_card);
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
`;

export const fieldCss = css`
  display: flex;
  flex-direction: column;
  gap: var(--space_2);
  label {
    font-size: 15px;
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
  p {
    margin: 0;
  }
`;

export const inputCss = (invalid = false) => css`
  box-sizing: border-box;
  width: 100%;
  height: 48px;
  padding: 0 14px;
  border: 1px solid ${invalid ? DANGER : 'var(--color_03)'};
  border-radius: var(--radius_mobile);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_16);
  color: #000;
`;

export const hintCss = css`
  font-size: 13px;
  color: var(--color_05);
`;

export const errorCss = css`
  font-size: 13px;
  font-weight: var(--font_weight_bold);
  color: ${DANGER};
`;

export const codeCss = css`
  font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
  font-size: var(--font_size_14);
  color: var(--color_06);
`;

/** 이용자 주소: 이 사이트 주소 + /restaurants/{주소 코드} */
export const userAddress = (addressCode: string) =>
  `${window.location.origin}/restaurants/${addressCode}`;
