import { css } from '@emotion/react';
import { useNavigate } from 'react-router-dom';
import { TextB20 } from '../common/Text';
import AdminButton from './AdminButton';

interface AdminNoticeProps {
  message: string;
  action?: { label: string; to: string };
}

/** 권한 없음처럼 다시 시도해도 풀리지 않는 상태의 안내. 장애 안내는 ErrorNotice 를 쓴다. */
const AdminNotice = ({ message, action }: AdminNoticeProps) => {
  const navigate = useNavigate();
  return (
    <div
      role="alert"
      css={css`
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space_5);
        padding: var(--space_20) var(--space_5);
        color: var(--color_06);
      `}
    >
      <TextB20>{message}</TextB20>
      {action && (
        <AdminButton type="button" onClick={() => navigate(action.to)}>
          {action.label}
        </AdminButton>
      )}
    </div>
  );
};

export default AdminNotice;
