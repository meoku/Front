// 로그인·가입·내 정보의 공통 모양 (시안 Auth*, AuthM*). 입력 칸과 큰 버튼은 adminStyles 를 같이 쓴다
import { css } from '@emotion/react';

export const MOBILE = '@media (max-width: 768px)';

export const titleCss = css`
  font-size: var(--font_size_24);
  font-weight: var(--font_weight_bold);
  line-height: 1.3;
  text-align: center;
  color: var(--color_06);
  ${MOBILE} {
    font-size: var(--font_size_20);
  }
`;

/** 흰 버튼: 칸 옆 버튼 */
export const secondaryCss = css`
  flex: none;
  height: 50px;
  padding: 0 var(--space_4);
  border: var(--border_default);
  border-radius: var(--radius_mobile);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
  cursor: pointer;
  &:disabled {
    background: var(--color_02);
    color: var(--color_05);
    cursor: not-allowed;
  }
`;

/** 줄 안의 작은 버튼: [비밀번호 바꾸기] */
export const viewCss = css`
  flex: none;
  height: 32px;
  padding: 0 var(--space_3);
  border: var(--border_default);
  border-radius: var(--radius_mobile_sm);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_12);
  color: var(--color_06);
  cursor: pointer;
  ${MOBILE} {
    height: 44px;
  }
`;

export const cardCss = css`
  border: var(--border_default);
  border-radius: var(--radius_widget);
  background: var(--background_color_02);
`;

export const cardRowCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space_3);
  padding: var(--space_3) var(--space_4);
  * + & {
    border-top: 1px solid var(--color_02);
  }
  ${MOBILE} {
    padding: var(--space_2) var(--space_4);
  }
`;

/** 칸과 오른쪽 버튼 */
export const inputRowCss = css`
  display: flex;
  gap: var(--space_2);
`;

/** 주요 버튼을 아직 누를 수 없을 때 */
export const disabledCss = css`
  &:disabled {
    background: var(--color_02);
    color: var(--color_05);
    cursor: not-allowed;
  }
`;

/** 주요 버튼 아래: 아직 누를 수 없는 이유 한 줄. 없어도 자리는 그대로다 */
export const missingCss = css`
  height: 18px;
  margin-top: 8px;
  font-size: 13px;
  line-height: 18px;
  text-align: center;
  color: var(--color_05);
`;

/** 양옆에 선이 있는 글자 */
export const dividerCss = css`
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: var(--font_size_14);
  line-height: 20px;
  white-space: nowrap;
  color: var(--color_04);
  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--color_03);
  }
`;

/** 화면 맨 아래의 "이미 회원이세요? 로그인" */
export const footLinkCss = css`
  margin-top: 8px;
  font-size: var(--font_size_14);
  line-height: 44px;
  text-align: center;
  color: var(--color_05);
  a {
    display: inline-block;
    padding: 0 8px;
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
`;
