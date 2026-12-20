import styled from '@emotion/styled';

const AdminButton = styled.button<{ primary?: boolean; small?: boolean }>`
  height: ${(p) => (p.small ? 36 : 44)}px;
  padding: 0 ${(p) => (p.small ? 'var(--space_3)' : 'var(--space_5)')};
  border: 1px solid ${(p) => (p.primary ? 'var(--color_01)' : 'var(--color_03)')};
  border-radius: ${(p) => (p.small ? '10px' : 'var(--radius_widget)')};
  background: ${(p) => (p.primary ? 'var(--color_01)' : 'var(--background_color_02)')};
  color: ${(p) => (p.primary ? 'var(--background_color_02)' : 'var(--color_06)')};
  font-family: inherit;
  font-size: ${(p) => (p.small ? 13 : 15)}px;
  font-weight: var(--font_weight_bold);
  white-space: nowrap;
  cursor: pointer;
  &:disabled,
  &[aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

export default AdminButton;
