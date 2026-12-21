import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchTemplates } from '../../api/restaurantApi';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import AdminNotice from '../../components/admin/AdminNotice';
import TemplateEditor from '../../components/admin/TemplateEditor';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { useMyAccount } from '../../hooks/useMyAccount';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';

interface TemplateContentAreaProps {
  onUnsavedChange: (unsaved: boolean) => void;
}

const TemplateContentArea = ({ onUnsavedChange }: TemplateContentAreaProps) => {
  const { data: me } = useMyAccount();
  const [searchParams] = useSearchParams();
  const ownId = me?.restaurant?.restaurantId;
  const restaurantId = Number(searchParams.get('restaurantId')) || ownId;

  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId as number),
    enabled: restaurantId !== undefined,
    // 편집 중에 다시 조회하지 않고, 화면에 새로 들어올 때는 항상 서버 내용으로 시작한다
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });

  if (restaurantId === undefined) return <AdminNotice message="식당을 골라 주세요." />;
  if (data) {
    if (data.length === 0) return <AdminNotice message="아직 템플릿이 없어요." />;
    return (
      <TemplateEditor
        key={restaurantId}
        restaurantId={restaurantId}
        initialTemplates={data}
        onUnsavedChange={onUnsavedChange}
      />
    );
  }
  if (!error) return <Loading />;

  const status = getErrorStatus(error);
  if (status === 401) {
    return (
      <AdminNotice
        message={getErrorMessage(error, '')}
        action={{ label: '로그인하기', to: '/login' }}
      />
    );
  }
  if (status === 403 || status === 404) {
    return (
      <AdminNotice
        message={getErrorMessage(error, '볼 수 있는 권한이 없어요.')}
        action={
          ownId && ownId !== restaurantId
            ? { label: '내 식당으로 가기', to: '/admin/template' }
            : undefined
        }
      />
    );
  }
  return (
    <div
      css={css`
        display: flex;
        justify-content: center;
      `}
    >
      <ErrorNotice onRetry={() => refetch()} />
    </div>
  );
};

/** SCR-MENU-0006 템플릿: 템플릿 여러 개, 식사·요일·코너 편집 */
const TemplatePage = () => {
  const [unsaved, setUnsaved] = useState(false);
  const blocker = useLeaveGuard(unsaved);

  return (
    <>
      <AdminHeader unsaved={unsaved} />
      <main
        css={css`
          max-width: 1600px;
          box-sizing: border-box;
          margin: 0 auto;
          padding: 36px 70px 56px;
        `}
      >
        <TemplateContentArea onUnsavedChange={setUnsaved} />
      </main>
      {blocker.state === 'blocked' && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="이 화면을 나가면 고친 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </>
  );
};

export default TemplatePage;
