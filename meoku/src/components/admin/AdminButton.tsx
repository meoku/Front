import styled from '@emotion/styled';
import { Link } from 'react-router-dom';

interface AdminButtonProps {
  /** 주황. 한 화면에 하나만 쓴다 */
  primary?: boolean;
  dark?: boolean;
  small?: boolean;
}

/** 관리 화면 버튼 (design-spec.md 0절 "버튼") */
const AdminButton = styled('button', {
  shouldForwardProp: (prop) => !['primary', 'dark', 'small'].includes(prop),
})<AdminButtonProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-sizing: border-box;
  height: ${(p) => (p.small ? 36 : 44)}px;
  padding: 0 ${(p) => (p.small ? 12 : p.primary ? 22 : 18)}px;
  border: 1px solid
    ${(p) => (p.primary ? 'var(--color_01)' : p.dark ? 'var(--color_06)' : 'var(--color_03)')};
  border-radius: ${(p) => (p.small ? 8 : 10)}px;
  background: ${(p) =>
    p.primary ? 'var(--color_01)' : p.dark ? 'var(--color_06)' : 'var(--background_color_02)'};
  color: ${(p) => (p.primary || p.dark ? 'var(--background_color_02)' : 'var(--color_06)')};
  font-family: inherit;
  font-size: ${(p) => (p.small ? 13 : p.primary ? 16 : 15)}px;
  font-weight: var(--font_weight_bold);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  &:disabled,
  &[aria-disabled='true'] {
    border-color: var(--color_02);
    background: var(--color_02);
    color: var(--color_04);
    cursor: not-allowed;
  }
`;

/** 다른 화면으로 가는 버튼 */
export const AdminLinkButton = AdminButton.withComponent(Link);

export default AdminButton;
