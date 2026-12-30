// 관리 화면 목록 끝의 [더보기]
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import AdminButton from './AdminButton';

interface AdminMoreProps {
  onClick: () => void;
  /** 받는 중. 초점을 잃지 않게 disabled 대신 aria-disabled */
  busy?: boolean;
  label?: string;
}

const AdminMore = ({ onClick, busy = false, label = '더보기' }: AdminMoreProps) => (
  <div
    css={css`
      display: flex;
      justify-content: center;
      padding: 12px;
    `}
  >
    <AdminButton
      type="button"
      aria-disabled={busy}
      onClick={() => !busy && onClick()}
      css={
        isMobile &&
        css`
          height: 48px;
        `
      }
    >
      {label}
    </AdminButton>
  </div>
);

export default AdminMore;
